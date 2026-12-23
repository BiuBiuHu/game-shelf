const cookie = (req, name) =>
  (req.headers.get('Cookie') || '')
    .split(/;\s*/)
    .find((p) => p.startsWith(name + '='))
    ?.slice(name.length + 1);
const setCookie = (name, value, ttl) =>
  name + '=' + value + '; Path=/; Max-Age=' + ttl + '; HttpOnly; Secure; SameSite=Lax';
async function digest(value) {
  const data = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(data), (b) => b.toString(16).padStart(2, '0')).join('');
}
async function identity(env, op, value) {
  const r = await env.IDENTITY.fetch('https://identity.internal/' + op, {
    method: 'POST',
    body: value,
    signal: AbortSignal.timeout(4500),
  });
  if (!r.ok) return null;
  return r.text();
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.origin !== env.ORIGIN) return new Response(null, { status: 403 });
    if (env.HUB && url.pathname === '/_shelf/entry') {
      if (
        request.method !== 'POST' ||
        request.headers.get('Origin') !== env.HUB ||
        !request.headers.get('Content-Type')?.startsWith('application/x-www-form-urlencoded') ||
        Number(request.headers.get('Content-Length')) > 512
      )
        return new Response(null, { status: 403 });
      const params = new URLSearchParams(await request.text());
      const destination = env.ORIGIN + (url.searchParams.get('invite') === '1' ? '/?invite=1' : '/');
      if (params.get('mode') === 'guest')
        return new Response(null, {
          status: 303,
          headers: {
            Location: destination,
            'Cache-Control': 'no-store',
            'Set-Cookie': setCookie('__Host-play', '', 0),
          },
        });
      const ticket = params.get('ticket');
      if (!ticket || !/^[a-zA-Z0-9_-]{43}$/.test(ticket)) return new Response(null, { status: 400 });
      const key = await identity(env, 'redeem', ticket);
      if (!key) return new Response('Launch expired. Return to Game Shelf.', { status: 403 });
      return new Response(null, {
        status: 303,
        headers: {
          Location: destination,
          'Cache-Control': 'no-store',
          'Set-Cookie': setCookie('__Host-play', key, 900),
        },
      });
    }
    if (url.pathname === '/_shelf/v1') {
      if (env.ONLINE !== true) return new Response(null, { status: 404 });
      if (request.headers.get('Origin') !== env.ORIGIN) return new Response(null, { status: 403 });
      if (request.method !== 'GET' || request.headers.get('Upgrade')?.toLowerCase() !== 'websocket') {
        return new Response(null, { status: 426 });
      }
      // Never forward client-supplied identity headers or raw cookies to a room.
      const internal = new Headers(request.headers);
      for (const h of ['Cookie', 'X-Player', 'X-Lease']) internal.delete(h);
      if (env.HUB) {
        const play = cookie(request, '__Host-play');
        if (play) {
          const lease = await digest(play);
          const player = await identity(env, 'resolve', lease);
          if (!player) return new Response('Session expired', { status: 401 });
          internal.set('X-Player', player);
          internal.set('X-Lease', lease);
        } else {
          const guest = cookie(request, '__Host-guest');
          if (!guest || !/^[0-9a-f-]{36}$/.test(guest)) return new Response(null, { status: 401 });
          internal.set('X-Player', await digest(env.ORIGIN + '|' + guest));
        }
      }
      return env.LOBBY.getByName(JSON.stringify([env.ORIGIN, env.GAME, env.VERSION])).fetch(
        new Request(request, { headers: internal }),
      );
    }
    if (!['GET', 'HEAD'].includes(request.method)) return new Response(null, { status: 405 });
    if (
      env.HUB &&
      (url.pathname.startsWith('/_shelf/') || request.headers.get('Service-Worker') === 'script')
    )
      return new Response(null, { status: 403 });
    const file = await env.ASSETS.fetch(request);
    const response = new Response(file.body, file);
    for (const [name, value] of Object.entries(env.HEADERS)) response.headers.set(name, value);
    if (env.ONLINE === true) {
      // 'self' does not imply WebSocket access consistently across browsers.
      const socket = env.ORIGIN.replace(/^http/, 'ws');
      response.headers.set(
        'Content-Security-Policy',
        env.HEADERS['Content-Security-Policy'].replace("connect-src 'self'", "connect-src 'self' " + socket),
      );
    }
    if (
      env.HUB &&
      (url.pathname === '/' || url.pathname === '/index.html') &&
      !cookie(request, '__Host-guest')
    ) {
      response.headers.append('Set-Cookie', setCookie('__Host-guest', crypto.randomUUID(), 604800));
    }
    return response;
  },
};

// One bounded coordinator per origin/game/build. All read-modify-write operations
// use synchronous SQLite KV; no await between selecting a seat and reserving it.
const QUEUE_MS = 90_000,
  REJOIN_MS = 30_000,
  ROOM_MS = 900_000;
const CAPACITY = 64,
  MAX_EVENTS = 128;
const label = (value) => typeof value === 'string' && /^[a-z0-9-]{1,24}$/.test(value);
const send = (ws, data) => {
  if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify(data));
};

export class Lobby {
  constructor(ctx, env) {
    this.env = env;
    this.ctx = ctx;
    this.store = ctx.storage.kv;
  }

  fetch(request) {
    if (this.ctx.getWebSockets().length >= CAPACITY) return new Response(null, { status: 429 });
    const pair = new WebSocketPair();
    const id = crypto.randomUUID();
    this.ctx.acceptWebSocket(pair[1], [id]);
    const player = request.headers.get('X-Player'),
      lease = request.headers.get('X-Lease');
    pair[1].serializeAttachment({
      id,
      player,
      lease,
      checkAt: Date.now() + 45000,
      since: Date.now(),
      count: 0,
      idle: Date.now() + 15_000,
    });
    this.schedule();
    return new Response(null, { status: 101, webSocket: pair[0] });
  }

  schedule() {
    if (!this.scheduled) {
      this.scheduled = true;
      this.ctx.storage.setAlarm(Date.now() + 5000);
    }
  }

  async alarm() {
    this.scheduled = false;
    const now = Date.now();
    let pending = false;
    for (const [key, room] of this.store.list()) {
      if (key.startsWith('@')) {
        if (room.until <= now) this.store.delete(key);
        else pending = true;
        continue;
      }
      if (!this.expired(room, now)) pending = true;
    }
    const checks = [];
    for (const ws of this.ctx.getWebSockets()) {
      const meta = ws.deserializeAttachment();
      if (meta.idle <= now) ws.close(4000, 'idle');
      else if (meta.lease && meta.checkAt <= now) {
        meta.checkAt = now + 45000;
        ws.serializeAttachment(meta);
        checks.push(
          identity(this.env, 'resolve', meta.lease)
            .catch(() => null)
            .then((player) => {
              if (!player || player !== meta.player) ws.close(4009, 'session expired');
            }),
        );
      }
    }
    if (pending || this.ctx.getWebSockets().length) {
      this.schedule();
    }
    await Promise.all(checks);
  }

  socket(id) {
    return id && this.ctx.getWebSockets(id)[0];
  }

  expired(room, now) {
    const expired = room.until <= now || room.players.some((p) => p.absentUntil <= now);
    if (expired) this.end(room, room.started ? 'expired' : 'timeout');
    return expired;
  }

  end(room, reason) {
    this.store.delete(room.code);
    for (const p of room.players) {
      const ws = this.socket(p.id);
      if (!ws) continue;
      const meta = ws.deserializeAttachment();
      ws.serializeAttachment({ ...meta, room: null, idle: Date.now() + 15_000 });
      send(ws, { type: 'ended', reason });
    }
  }

  announce(room, joined) {
    this.store.put(room.code, room);
    const players = room.players.map((p) => ({ seat: p.seat, online: !!p.id }));
    for (const player of room.players) {
      const ws = this.socket(player.id);
      if (!ws) continue;
      const state = {
        type: 'room',
        code: room.code,
        size: room.size,
        seat: player.seat,
        started: room.started,
        public: room.public,
        players,
        until: room.until,
      };
      if (ws.deserializeAttachment().id === joined) {
        state.ticket = player.ticket;
        state.history = room.events;
      }
      send(ws, state);
    }
  }

  webSocketMessage(ws, raw) {
    const meta = ws.deserializeAttachment(),
      now = Date.now();
    const error = (code) => send(ws, { type: 'error', code });
    if (now - meta.since >= 1000) {
      meta.since = now;
      meta.count = 0;
    }
    meta.count++;
    ws.serializeAttachment(meta);
    if (meta.count > 16) return ws.close(4008, 'rate_limit');
    if (typeof raw !== 'string' || raw.length > 1024 || new TextEncoder().encode(raw).length > 1024) {
      return ws.close(4009, 'frame_limit');
    }
    let msg;
    try {
      msg = JSON.parse(raw);
    } catch {
      return error('bad_request');
    }
    if (!msg || typeof msg.op !== 'string') return error('bad_request');
    const { op, code, mode = 'default', region = 'auto', size = 2 } = msg;
    if (meta.room) {
      const room = this.store.get(meta.room);
      if (!room || this.expired(room, now)) return;
      const player = room.players.find((p) => p.id === meta.id);
      if (!player) return error('not_member');
      if (op === 'leave' || op === 'cancel') {
        if (op === 'cancel' && room.started) return error('already_started');
        return this.depart(room, player, ws, false);
      }
      if (op !== 'event') return error('already_joined');
      if (!room.started || room.players.some((p) => !p.id)) return error('not_ready');
      if (msg.data === undefined) return error('bad_request');
      if (room.events.length >= MAX_EVENTS) return error('event_limit');
      const event = { type: 'event', seq: room.events.length + 1, seat: player.seat, data: msg.data };
      room.events.push(event);
      this.store.put(room.code, room);
      for (const p of room.players) send(this.socket(p.id), event);
      return;
    }
    if (!['create', 'match', 'join', 'rejoin'].includes(op)) return error('not_member');
    let room, player;
    if (op === 'join' || op === 'rejoin') {
      if (typeof code !== 'string' || !/^[A-F0-9]{8}$/.test(code)) return error('bad_code');
      room = this.store.get(code);
      if (!room || this.expired(room, now)) return error('room_missing');
      if (op === 'rejoin') {
        player = room.players.find((p) => p.ticket === msg.ticket && p.player === meta.player);
        if (!player) return error('bad_ticket');
        // Replace a half-open socket. Its late close must not evict this seat.
        this.socket(player.id)?.close(4001, 'replaced');
        player.ticket = crypto.randomUUID();
      } else if (room.public || room.started) return error('unavailable');
    } else {
      if (!Number.isInteger(size) || size < 2 || size > 8 || !label(mode) || !label(region)) {
        return error('bad_options');
      }
      if (meta.player) {
        const key = '@' + meta.player;
        const bucket = this.store.get(key);
        const rate = bucket && bucket.until > now ? bucket : { until: now + 60000, count: 0 };
        if (rate.count >= 12) return error('rate_limit');
        rate.count++;
        this.store.put(key, rate);
      }
      const queue = JSON.stringify([mode, region, size]);
      let count = 0;
      for (const [key, candidate] of this.store.list()) {
        if (key.startsWith('@')) continue;
        if (this.expired(candidate, now)) continue;
        count++;
        if (op === 'match' && candidate.public && !candidate.started && candidate.queue === queue) {
          room = candidate;
          break;
        }
      }
      if (!room) {
        if (count >= CAPACITY) return error('busy');
        let fresh;
        do {
          fresh = crypto.randomUUID().slice(0, 8).toUpperCase();
        } while (this.store.get(fresh));
        room = {
          code: fresh,
          queue,
          size,
          players: [],
          public: op === 'match',
          events: [],
          started: false,
          until: now + QUEUE_MS,
        };
      }
    }
    if (!player) {
      let seat = 1;
      while (room.players.some((p) => p.seat === seat)) seat++;
      player = { seat, player: meta.player, ticket: crypto.randomUUID() };
      room.players.push(player);
      if (room.players.length === room.size) {
        room.started = true;
        room.until = now + ROOM_MS;
      }
    }
    player.id = meta.id;
    delete player.absentUntil;
    ws.serializeAttachment({ ...meta, room: room.code, idle: undefined });
    this.announce(room, meta.id);
  }

  depart(room, player, ws, disconnected) {
    if (room.started && !disconnected) return this.end(room, 'left');
    if (room.started) {
      player.absentUntil = Date.now() + REJOIN_MS;
      player.id = null;
    } else {
      room.players = room.players.filter((p) => p !== player);
    }
    if (!disconnected) {
      ws.serializeAttachment({ ...ws.deserializeAttachment(), room: null, idle: Date.now() + 15_000 });
      send(ws, { type: 'ended', reason: 'cancelled' });
    }
    if (room.players.length) this.announce(room);
    else this.store.delete(room.code);
  }

  webSocketClose(ws) {
    const meta = ws.deserializeAttachment();
    const room = meta.room && this.store.get(meta.room);
    const player = room?.players.find((p) => p.id === meta.id);
    if (player) this.depart(room, player, ws, true);
    if (ws.readyState === WebSocket.CLOSING) ws.close(1000, 'closed');
  }

  webSocketError(ws) {
    this.webSocketClose(ws);
  }
}
