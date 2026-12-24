// The production game service is isolated from both Pages and the staging Worker.
import { createHmac, timingSafeEqual } from 'node:crypto';
import { Buffer } from 'node:buffer';
import { Lobby } from '../../multiplayer/worker.mjs';
import { Store, Problem, requireThat, random, hash } from '../store.mjs';
import { provider } from '../staging/providers.mjs';
import schema from '../schema.sql';

const site = 'https://gameshelf.top';
const service = 'https://play.gameshelf.top';
const live = (env) => env.MODE === 'gameshelf-production';
const apiOrigin = (env) => (live(env) ? service : env.STAGING_ORIGIN);
const clientOrigin = (env) => (live(env) ? site : env.STAGING_ORIGIN);
const games = ['orbit', 'comet', 'lights'];
const read = (req, name) =>
  req.headers
    .get('Cookie')
    ?.split(/;\s*/)
    .find((s) => s.startsWith(name + '='))
    ?.slice(name.length + 1);
const cookie = (name, value) =>
  name + '=' + value + '; HttpOnly; Secure; Path=/; SameSite=Lax; Max-Age=' + (value ? 3600 : 0);
const mac = (env, ...parts) =>
  createHmac('sha256', env.SESSION_SECRET)
    .update(JSON.stringify([apiOrigin(env), ...parts]))
    .digest('base64url');
const headers = {
  'Cache-Control': 'private, no-store',
  'X-Robots-Tag': 'noindex, nofollow',
  'Referrer-Policy': 'strict-origin',
  'X-Content-Type-Options': 'nosniff',
  'Content-Security-Policy':
    "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; connect-src 'self' wss://gs-site-stg.491887095.workers.dev; frame-ancestors 'none'; form-action 'self'; base-uri 'none'; object-src 'none'",
};
const reply = (body, status, extra = {}) => new Response(body, { status, headers: { ...headers, ...extra } });
const redirect = (path, session) =>
  reply(null, 303, { Location: path, ...(session ? { 'Set-Cookie': cookie('__Host-gs', session) } : {}) });
const fail = (err) => reply(null, err instanceof Problem ? err.status : 503);
const enabled = (env) =>
  env.OAUTH_ENABLED === '1'
    ? ['github', 'google'].filter(
        (id) => env[id.toUpperCase() + '_CLIENT_ID'] && env[id.toUpperCase() + '_CLIENT_SECRET'],
      )
    : [];
const scope = (game, env) => (live(env) ? 'gs-site/v1/' : 'gs-site-stg/v1/') + game;
const accounts = (env) => env.ACCOUNTS.getByName(live(env) ? 'production-v1' : 'preview-v1');
const accessPage =
  '<!doctype html><html lang="zh"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Game Shelf · 预发访问</title><style>body{margin:12vh auto;padding:24px;max-width:380px;background:#161321;color:white;font:16px system-ui}input,button{box-sizing:border-box;width:100%;padding:14px;margin:10px 0;border:0;border-radius:10px}button{background:#ffe090;font-weight:bold}</style><h1>Game Shelf · 预发</h1><form action="/_preview" method="post"><label>预发访问码<input type="password" autocomplete="off" name="key" required maxlength="43"></label><button>进入预发</button><p role="status"></p></form><script defer src="/_preview.js"></script></html>';

async function previewGate(req, env) {
  const u = new URL(req.url);
  requireThat(
    u.origin === env.STAGING_ORIGIN && /^https:\/\/gs-site-stg\.[a-z0-9-]+\.workers\.dev$/.test(u.origin),
  );
  requireThat(
    /^[\w-]{43}$/.test(env.PREVIEW_KEY || '') &&
      /^[\w-]{43}$/.test(env.SESSION_SECRET || '') &&
      Date.now() < Number(env.PREVIEW_UNTIL),
    503,
  );
  if (u.pathname === '/_preview.js' && req.method === 'GET') {
    return reply(
      `
      const form = document.querySelector('form');
      form.addEventListener('submit', async event => {
        event.preventDefault();
        const button = form.querySelector('button');
        button.disabled = true;
        try {
          const result = await fetch('/_preview', {
            method:'POST',body:new URLSearchParams(new FormData(form)),
            headers:{'X-Preview-Form':'1'},redirect:'error'
          });
          if(result.status !== 204) throw Error();
          location.replace('/zh/');
        } catch {
          form.querySelector('[role=status]').textContent='访问码无效或已过期，请重试。';
          button.disabled=false;
        } finally {form.reset();}
      });`,
      200,
      { 'Content-Type': 'text/javascript; charset=utf-8' },
    );
  }
  if (u.pathname === '/_preview' && req.method === 'GET')
    return reply(accessPage, 200, { 'Content-Type': 'text/html; charset=utf-8' });
  if (u.pathname === '/_preview' && req.method === 'POST') {
    requireThat(
      req.headers.get('origin') === u.origin && Number(req.headers.get('content-length') ?? Infinity) < 128,
    );
    const k = new URLSearchParams(await req.text()).get('key');
    requireThat(/^[\w-]{43}$/.test(k || '') && timingSafeEqual(Buffer.from(k), Buffer.from(env.PREVIEW_KEY)));
    const end = Date.now() + 3600000;
    const script = req.headers.get('X-Preview-Form') === '1';
    return reply(null, script ? 204 : 303, {
      ...(script ? {} : { Location: '/zh/' }),
      'Set-Cookie': cookie('__Host-preview', end + '.' + mac(env, 'preview', end, env.PREVIEW_KEY)),
    });
  }
  const [exp, tag] = (read(req, '__Host-preview') || '').split('.');
  if (!(Number(exp) > Date.now() && tag === mac(env, 'preview', Number(exp), env.PREVIEW_KEY))) {
    if (req.method === 'GET' && ['/', '/zh/'].includes(u.pathname))
      return reply(accessPage, 403, { 'Content-Type': 'text/html; charset=utf-8' });
    return reply(null, 403);
  }
}

async function handle(req, env) {
  const u = new URL(req.url);
  if (live(env)) {
    requireThat(
      u.origin === service &&
        !env.PREVIEW_KEY &&
        !env.STAGING_ORIGIN &&
        /^[\w-]{43}$/.test(env.SESSION_SECRET || ''),
      503,
    );
    if (u.pathname === '/health' && req.method === 'GET') return reply('ok', 200);
    if (u.pathname === '/privacy/' && ['GET', 'HEAD'].includes(req.method)) return env.ASSETS.fetch(req);
    requireThat(env.READY === '1', 503);
    if (
      !u.pathname.startsWith('/v1/') &&
      !/^\/_shelf\/v1\//.test(u.pathname) &&
      !/^\/play\/(orbit|comet|lights)\//.test(u.pathname)
    )
      return reply(null, 404);
  } else {
    const denied = await previewGate(req, env);
    if (denied) return denied;
  }
  if (u.pathname.startsWith('/v1/')) {
    const origin = req.headers.get('origin');
    if (live(env) && !u.pathname.startsWith('/v1/callback/')) {
      requireThat(origin === site);
      if (req.method === 'OPTIONS')
        return reply(null, 204, {
          'Access-Control-Allow-Origin': site,
          'Access-Control-Allow-Credentials': 'true',
          'Access-Control-Allow-Methods': 'GET, POST',
          'Access-Control-Allow-Headers': 'Content-Type, X-CSRF-Token',
          'Access-Control-Max-Age': '600',
          Vary: 'Origin',
        });
    }
    requireThat(
      req.method === 'GET' ||
        (req.method === 'POST' && Number(req.headers.get('content-length') ?? Infinity) <= 1024),
      413,
    );
    const r = await accounts(env).fetch(req);
    if (!live(env) || origin !== site) return r;
    const response = new Response(r.body, r);
    response.headers.set('Access-Control-Allow-Origin', site);
    response.headers.set('Access-Control-Allow-Credentials', 'true');
    response.headers.set('Vary', 'Origin');
    return response;
  }
  const ws = /^\/_shelf\/v1\/(orbit|comet|lights)$/.exec(u.pathname);
  if (ws) {
    requireThat(
      req.method === 'GET' &&
        req.headers.get('origin') === u.origin &&
        req.headers.get('upgrade')?.toLowerCase() === 'websocket',
    );
    const game = ws[1],
      key = read(req, '__Host-gs');
    requireThat(key, 401);
    const identity = await accounts(env).fetch('https://internal/lease', {
      method: 'POST',
      body: JSON.stringify({ game, key }),
    });
    if (!identity.ok) return reply(null, 401);
    const { player, lease } = await identity.json();
    return env.LOBBY.getByName(scope(game, env)).fetch('https://internal/socket', {
      headers: { Upgrade: 'websocket', 'X-Player': player, 'X-Lease': lease },
    });
  }
  requireThat(['GET', 'HEAD'].includes(req.method) && req.headers.get('service-worker') !== 'script', 404);
  const file = await env.ASSETS.fetch(req);
  const response = new Response(file.body, file);
  for (const [key, value] of Object.entries(headers)) response.headers.set(key, value);
  if (live(env))
    response.headers.set(
      'Content-Security-Policy',
      "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; connect-src 'self' wss://play.gameshelf.top; frame-ancestors 'none'; form-action 'self'; base-uri 'none'; object-src 'none'",
    );
  if (/^\/play\/(orbit|comet|lights)\/$/.test(u.pathname) && !read(req, '__Host-gs'))
    response.headers.append('Set-Cookie', cookie('__Host-gs', random()));
  return response;
}
export default {
  async fetch(req, env) {
    try {
      return await handle(req, env);
    } catch (e) {
      return fail(e);
    }
  },
};

export class SiteLobby extends Lobby {
  constructor(ctx, env) {
    super(ctx, {
      IDENTITY: { fetch: async (url, init) => accounts(env).fetch('https://internal/resolve', init) },
    });
  }
}

// Store runs on one SQLite Durable Object. All batches use storage transactions.
function database(storage) {
  storage.sql.exec(schema);
  storage.sql.exec('CREATE TABLE IF NOT EXISTS quota (hour INTEGER PRIMARY KEY, used INTEGER NOT NULL)');
  return {
    prepare(sql) {
      return {
        bind(...args) {
          const rows = () => storage.sql.exec(sql, ...args).toArray();
          return { first: () => rows()[0] ?? null, all: () => ({ results: rows() }), run: () => rows() };
        },
      };
    },
    batch(stmts) {
      return storage.transactionSync(() => stmts.map((s) => s.run()));
    },
  };
}
export class Accounts {
  constructor(ctx, env) {
    this.env = env;
    this.ctx = ctx;
    this.s = new Store(database(ctx.storage));
  }
  async alarm() {
    await this.s.exclusive(async () => {
      const now = Date.now();
      await this.s.cleanup();
      await this.s
        .stmt('DELETE FROM people WHERE touched<?', now - (live(this.env) ? 90 * 86400000 : 3600000))
        .run();
      await this.s.stmt('DELETE FROM quota WHERE hour<?', Math.floor(now / 3600000)).run();
      if (await this.s.one('SELECT 1 FROM people LIMIT 1')) await this.ctx.storage.setAlarm(now + 3600000);
    });
  }
  async fetch(req) {
    try {
      const url = new URL(req.url);
      if (url.origin === 'https://internal')
        return await this.s.exclusive(async () => {
          requireThat(req.method === 'POST');
          if (url.pathname === '/resolve') {
            const [game, digest] = (await req.text()).split(':');
            requireThat(games.includes(game));
            const user = await this.s.one(
              'SELECT person FROM sessions WHERE hash=? AND idle>? AND expires>?',
              digest,
              Date.now(),
              Date.now(),
            );
            requireThat(user);
            return reply(hash(scope(game, this.env) + '|' + user.person), 200);
          }
          requireThat(url.pathname === '/lease');
          const { game, key } = await req.json();
          requireThat(games.includes(game) && /^[\w-]{43}$/.test(key));
          const s = (await this.s.session(key)) || (await this.s.guest(key));
          if (!(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(Date.now() + 3600000);
          return Response.json({
            player: hash(scope(game, this.env) + '|' + s.id),
            lease: game + ':' + s.hash,
          });
        });
      return await this.api(req, url);
    } catch (e) {
      return fail(e);
    }
  }
  async api(req, url) {
    const env = this.env,
      s = this.s,
      path = url.pathname,
      providers = enabled(env);
    requireThat(url.origin === apiOrigin(env));
    const raw = read(req, '__Host-gs');
    const key = raw || random();
    requireThat(/^[\w-]{43}$/.test(key));
    const csrf = mac(env, 'csrf', key);
    const json = (data, rotated) =>
      reply(JSON.stringify(data), 200, {
        'Content-Type': 'application/json',
        ...(rotated !== undefined ? { 'Set-Cookie': cookie('__Host-gs', rotated) } : {}),
      });
    const cb = /^\/v1\/callback\/(google|github)$/.exec(path);
    if (cb && req.method === 'GET') {
      const back = (live(env) ? site : '') + '/rooms/?status=',
        id = cb[1];
      requireThat(providers.includes(id), 404);
      try {
        requireThat(raw && url.searchParams.getAll('state').length === 1);
        const flow = await s.exclusive(async () =>
          s.consume(await s.session(key), id, url.searchParams.get('state')),
        );
        if (url.searchParams.has('error')) return redirect(back + 'cancel');
        const user = await provider(env, id).finish(url, flow);
        const sub = mac(env, 'player', id, user.subject);
        const rotated = await s.exclusive(async () => {
          const current = await s.session(key);
          requireThat(current && current.hash === flow.session);
          return s.login(current, { provider: id, subject: sub, name: '玩家 ' + sub.slice(0, 6) });
        });
        return redirect(back + 'ok', rotated);
      } catch {
        return redirect(back + 'retry');
      }
    }
    return s.exclusive(async () => {
      let user = raw ? await s.session(key) : null;
      if (req.method === 'GET' && path === '/v1/me')
        return json(
          {
            csrf,
            providers,
            games: games.map((game) => ({ game })),
            recent: user ? await s.history(user.id) : [],
            pending: user?.source ? await s.history(user.source) : [],
            user: user?.provider ? { provider: user.provider, name: user.name } : null,
          },
          raw ? undefined : key,
        );
      requireThat(
        req.method === 'POST' &&
          raw &&
          req.headers.get('origin') === clientOrigin(env) &&
          req.headers.get('x-csrf-token') === csrf &&
          req.headers.get('content-type') === 'application/json',
      );
      const body = await req.json();
      const login = /^\/v1\/login\/(google|github)$/.exec(path);
      if (path === '/v1/logout') {
        if (user) await s.logout(user);
        return json({ ok: true }, '');
      }
      if (live(env) && path === '/v1/delete') {
        requireThat(user?.provider && body.confirm === true);
        await s.stmt('DELETE FROM people WHERE id=?', user.id).run();
        return json({ ok: true }, '');
      }
      if (path === '/v1/imports') {
        requireThat(user?.provider);
        await s.importHistory(user, body.accept === true);
        return json({ ok: true });
      }
      requireThat(
        login ? providers.includes(login[1]) : path === '/v1/launch' && games.includes(body.game),
        404,
      );
      if (!(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(Date.now() + 3600000);
      if (!user) user = await s.guest(key);
      if (login) {
        requireThat(
          await s.one(
            'INSERT INTO quota VALUES(?,1) ON CONFLICT(hour) DO UPDATE SET used=used+1 WHERE used<? RETURNING used',
            Math.floor(Date.now() / 3600000),
            live(env) ? 400 : 40,
          ),
          429,
        );
        const flow = await provider(env, login[1]).begin();
        await s.start(user, login[1], flow);
        return json({ url: flow.url.href });
      }
      await s.record(user, body.game);
      return json({ path: '/play/' + body.game + '/' });
    });
  }
}
