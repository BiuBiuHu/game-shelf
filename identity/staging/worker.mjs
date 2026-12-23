import { createHmac } from 'node:crypto';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { hash, random, requireThat, Problem } from '../store.mjs';
import { provider } from './providers.mjs';
import { page } from './page.mjs';

const cookieName = '__Host-gs-pilot';
const cookie = (key) =>
  cookieName + '=' + key + '; HttpOnly; Secure; Path=/; SameSite=Lax; Max-Age=' + (key ? 3600 : 0);
const reply = (body, status = 200, extra = {}) =>
  new Response(body, {
    status,
    headers: {
      'Cache-Control': 'no-store',
      'Referrer-Policy': 'no-referrer',
      'X-Content-Type-Options': 'nosniff',
      'X-Robots-Tag': 'noindex, nofollow',
      'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
      ...extra,
    },
  });
const back = (status, key) =>
  reply(null, 303, {
    Location: '/?status=' + status,
    ...(key === undefined ? {} : { 'Set-Cookie': cookie(key) }),
  });
let verifier;
async function access(req, env) {
  const assertion = req.headers.get('cf-access-jwt-assertion');
  requireThat(assertion);
  const issuer = env.ACCESS_ISSUER;
  if (verifier?.issuer !== issuer)
    verifier = { issuer, keys: createRemoteJWKSet(new URL(issuer + '/cdn-cgi/access/certs')) };
  try {
    const { payload } = await jwtVerify(assertion, verifier.keys, {
      algorithms: ['RS256'],
      issuer,
      audience: env.ACCESS_AUD,
      requiredClaims: ['sub', 'exp', 'iat'],
    });
    requireThat(payload.type === 'app' && typeof payload.sub === 'string' && payload.sub);
    return payload.sub;
  } catch {
    throw new Problem(403, '需要预发访问权限');
  }
}

async function handle(req, env) {
  const u = new URL(req.url);
  const elapsed = Date.now() - Number(env.WINDOW_START_MS);
  requireThat(
    env.MODE === 'identity-staging' &&
      env.ENABLED === '1' &&
      elapsed >= 0 &&
      elapsed < 3600000 &&
      ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'GITHUB_CLIENT_ID', 'GITHUB_CLIENT_SECRET'].every(
        (k) => typeof env[k] === 'string' && env[k].length > 0 && !/\s/.test(env[k]),
      ) &&
      /^https:\/\/gs-id-stg\.[a-z0-9-]+\.workers\.dev$/.test(env.STAGING_ORIGIN) &&
      /^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(env.ACCESS_ISSUER) &&
      /^[a-f0-9]{64}$/.test(env.ACCESS_AUD) &&
      /^[\w-]{32,128}$/.test(env.SESSION_SECRET ?? '') &&
      /^[\w-]{12,64}$/.test(env.EPOCH ?? '') &&
      env.PILOT_DB,
    503,
  );
  requireThat(u.origin === env.STAGING_ORIGIN && !u.username && !u.password);
  const sub = await access(req, env);
  const sql = (query, ...args) => env.PILOT_DB.prepare(query).bind(...args);
  requireThat(
    await sql('SELECT 1 FROM pilot_guard WHERE id=1 AND origin=? AND epoch=?', u.origin, env.EPOCH).first(),
    503,
  );
  const mac = (...parts) =>
    createHmac('sha256', env.SESSION_SECRET)
      .update(JSON.stringify([u.origin, env.EPOCH, ...parts]))
      .digest('hex');
  const raw = /(?:^|;\s*)__Host-gs-pilot=([\w-]{43})(?:;|$)/.exec(req.headers.get('cookie') || '')?.[1];
  const key = raw || random(),
    browser = mac('browser', sub, key),
    csrf = mac('csrf', browser);
  const now = Date.now(),
    path = u.pathname;
  if (req.method === 'GET' && (path === '/' || path === '/v1/me')) {
    const user = raw
      ? await sql(
          'SELECT provider,substr(player,1,12) AS player FROM pilot_sessions WHERE browser=? AND player IS NOT NULL AND expires>?',
          browser,
          now,
        ).first()
      : null;
    const headers = raw ? {} : { 'Set-Cookie': cookie(key) };
    if (path === '/v1/me')
      return reply(JSON.stringify({ environment: env.MODE, user, csrf }), 200, {
        'Content-Type': 'application/json',
        ...headers,
      });
    const nonce = random();
    return reply(page(user, csrf, u.searchParams.get('status'), nonce), 200, {
      ...headers,
      'Referrer-Policy': 'strict-origin',
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Security-Policy':
        "default-src 'none'; base-uri 'none'; frame-ancestors 'none'; style-src 'nonce-" +
        nonce +
        "'; form-action 'self' https://accounts.google.com https://github.com",
    });
  }
  const cb = path.match(/^\/v1\/callback\/(google|github)$/);
  if (cb && req.method === 'GET') {
    const state = u.searchParams.get('state');
    if (!raw || !state || u.searchParams.getAll('state').length !== 1) return back('retry');
    // Claim a single attempt, then conditionally rotate. Logout or a newer start wins over a late exchange.
    const flow = await sql(
      'UPDATE pilot_sessions SET hash=NULL WHERE browser=? AND provider=? AND hash=? AND expires>? RETURNING verifier,nonce',
      browser,
      cb[1],
      hash(state),
      now,
    ).first();
    if (!flow) return back('retry');
    const discard = () =>
      sql('DELETE FROM pilot_sessions WHERE browser=? AND nonce=?', browser, flow.nonce).run();
    if (u.searchParams.has('error')) {
      await discard();
      return back(
        u.searchParams.get('error') === 'access_denied' && !u.searchParams.has('code') ? 'cancel' : 'retry',
      );
    }
    let identity;
    try {
      identity = await provider(env, cb[1]).finish(u, { ...flow, hash: hash(state) });
    } catch {
      await discard();
      return back('retry');
    }
    const rotated = random(),
      time = Date.now();
    const ok = await sql(
      'UPDATE pilot_sessions SET browser=?, player=?, verifier=NULL,nonce=NULL,expires=? WHERE browser=? AND nonce=? AND expires>? AND EXISTS(SELECT 1 FROM pilot_guard WHERE id=1 AND origin=? AND epoch=?) RETURNING 1',
      mac('browser', sub, rotated),
      mac('player', cb[1], identity.subject),
      Math.min(time + 3600000, Number(env.WINDOW_START_MS) + 3600000),
      browser,
      flow.nonce,
      time,
      u.origin,
      env.EPOCH,
    ).first();
    return ok ? back('ok', rotated) : back('retry');
  }
  const login = path.match(/^\/v1\/login\/(google|github)$/);
  requireThat(req.method === 'POST' && (login || path === '/v1/logout'), 404);
  requireThat(
    raw &&
      req.headers.get('origin') === u.origin &&
      req.headers.get('content-type') === 'application/x-www-form-urlencoded',
  );
  requireThat(Number(req.headers.get('content-length') ?? Infinity) <= 256, 413);
  const body = new URLSearchParams(await req.text());
  requireThat(body.size === 1 && body.get('csrf') === csrf);
  if (!login) {
    await sql('DELETE FROM pilot_sessions WHERE browser=?', browser).run();
    return back('out', '');
  }
  const p = provider(env, login[1]);
  const windowStart = Number(env.WINDOW_START_MS);
  // Aggregate test budget across all Access members and Worker instances.
  requireThat(
    await sql(
      'INSERT INTO pilot_quota VALUES(?,1) ON CONFLICT(bucket) DO UPDATE SET used=used+1 WHERE used<40 RETURNING used',
      windowStart,
    ).first(),
    429,
  );
  const flow = await p.begin();
  const [, , result] = await env.PILOT_DB.batch([
    sql('DELETE FROM pilot_sessions WHERE expires<=?', now),
    sql('DELETE FROM pilot_quota WHERE bucket<?', windowStart),
    sql(
      'INSERT INTO pilot_sessions VALUES(?,?,?,?,?,NULL,?) ON CONFLICT(browser) DO UPDATE SET provider=excluded.provider,hash=excluded.hash,verifier=excluded.verifier,nonce=excluded.nonce,expires=excluded.expires WHERE player IS NULL',
      browser,
      login[1],
      hash(flow.state),
      flow.verifier,
      flow.nonce,
      now + 300000,
    ),
  ]);
  requireThat(result.meta.changes === 1, 409);
  return reply(null, 303, { Location: flow.url.href });
}
export default {
  async fetch(req, env) {
    try {
      return await handle(req, env);
    } catch (err) {
      const status = err instanceof Problem ? err.status : 503;
      return reply(
        {
          403: '访问受限，请重新打开预发入口。',
          404: '未开放此入口。',
          409: '请先退出当前账号。',
          429: '已达本次测试上限。',
        }[status] || '验证暂时不可用，请稍后重试。',
        status,
        { 'Content-Type': 'text/plain; charset=utf-8' },
      );
    }
  },
};
