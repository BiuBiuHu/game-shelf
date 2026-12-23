export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.origin !== env.ORIGIN) return new Response(null, { status: 403 });
    if (url.pathname === '/_shelf/v1') {
      if (env.ONLINE !== true) return new Response(null, { status: 404 });
      if (request.headers.get('Origin') !== env.ORIGIN) return new Response(null, { status: 403 });
      if (request.method !== 'GET' || request.headers.get('Upgrade')?.toLowerCase() !== 'websocket') {
        return new Response(null, { status: 426 });
      }
      return env.LOBBY.getByName(JSON.stringify([env.ORIGIN, env.GAME, env.VERSION])).fetch(request);
    }
    if (!['GET', 'HEAD'].includes(request.method)) return new Response(null, { status: 405 });
    const file = await env.ASSETS.fetch(request);
    const response = new Response(file.body, file);
    for (const [name, value] of Object.entries(env.HEADERS)) response.headers.set(name, value);
    if (env.ONLINE === true) {
      // 'self' does not imply WebSocket access consistently across browsers.
      const socket = env.ORIGIN.replace(/^http/, 'ws');
      response.headers.set(
        'Content-Security-Policy',
        env.HEADERS['Content-Security-Policy'].replace(
          "connect-src 'self'",
          "connect-src 'self' " + socket,
        ),
      );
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
  constructor(ctx) {
    this.ctx = ctx;
    this.store = ctx.storage.kv;
  }

  fetch() {
    if (this.ctx.getWebSockets().length >= CAPACITY) return new Response(null, { status: 429 });
    const pair = new WebSocketPair();
    const id = crypto.randomUUID();
    this.ctx.acceptWebSocket(pair[1], [id]);
    pair[1].serializeAttachment({ id, since: Date.now(), count: 0, idle: Date.now() + 15_000 });
    this.schedule();
    return new Response(null, { status: 101, webSocket: pair[0] });
  }

  schedule() {
    if (!this.scheduled) {
      this.scheduled = true;
      this.ctx.storage.setAlarm(Date.now() + 5000);
    }
  }

  alarm() {
    this.scheduled = false;
    const now = Date.now();
    let pending = false;
    for (const [, room] of this.store.list()) {
      if (!this.expired(room, now)) pending = true;
    }
    for (const ws of this.ctx.getWebSockets()) {
      if (ws.deserializeAttachment().idle <= now) ws.close(4000, 'idle');
    }
    if (pending || this.ctx.getWebSockets().length) {
      this.schedule();
    }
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
        player = room.players.find((p) => p.ticket === msg.ticket);
        if (!player) return error('bad_ticket');
        // Replace a half-open socket. Its late close must not evict this seat.
        this.socket(player.id)?.close(4001, 'replaced');
        player.ticket = crypto.randomUUID();
      } else if (room.public || room.started) return error('unavailable');
    } else {
      if (!Number.isInteger(size) || size < 2 || size > 8 || !label(mode) || !label(region)) {
        return error('bad_options');
      }
      const queue = JSON.stringify([mode, region, size]);
      let count = 0;
      for (const [, candidate] of this.store.list()) {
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
      player = { seat, ticket: crypto.randomUUID() };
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
