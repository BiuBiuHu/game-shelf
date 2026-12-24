import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';
import { exportJWK, generateKeyPair, SignJWT } from 'jose';
import { random } from '../store.mjs';

const origin = 'https://gs-site-stg.test.workers.dev';
const preview = random();
const site = 'https://gameshelf.top';
const service = 'https://play.gameshelf.top';
async function create(t, overrides = {}, googleExchange) {
  const prod = overrides.MODE === 'gameshelf-production';
  const bundle = await build({
    entryPoints: ['site/worker.mjs'],
    bundle: true,
    format: 'esm',
    write: false,
    platform: 'browser',
    external: ['node:crypto', 'node:buffer'],
    loader: { '.sql': 'text' },
  });
  const mf = new Miniflare(
    convertV4MiniflareOptions({
      cf: false,
      host: '127.0.0.1',
      modules: true,
      script: bundle.outputFiles[0].text,
      compatibilityDate: '2026-12-14',
      compatibilityFlags: ['nodejs_compat'],
      durableObjects: {
        ACCOUNTS: { className: 'Accounts', useSQLite: true },
        LOBBY: { className: 'SiteLobby', useSQLite: true },
      },
      bindings: {
        SESSION_SECRET: random(),
        ...(prod
          ? {}
          : {
              STAGING_ORIGIN: origin,
              PREVIEW_KEY: preview,
              PREVIEW_UNTIL: String(Date.now() + 60000),
            }),
        OAUTH_ENABLED: '0',
        ...overrides,
      },
      outboundService: async (req) => {
        if (req.url === 'https://github.com/login/oauth/access_token')
          return Response.json({
            access_token: random(),
            token_type: 'bearer',
            scope: '',
          });
        if (req.url === 'https://api.github.com/user')
          return Response.json({ id: 123, login: 'do-not-store' });
        if (googleExchange) return googleExchange(req);
        throw Error('unknown service');
      },
    }),
  );
  t.after(() => mf.dispose());
  return (path, headers = {}, body, method = body ? 'POST' : 'GET') =>
    mf.dispatchFetch((prod ? service : origin) + path, {
      method,
      headers: { origin: prod ? site : origin, ...headers },
      body,
      redirect: 'manual',
    });
}
const ck = (r) => r.headers.get('set-cookie').split(';')[0];
test('private preview denies unauthenticated traffic and absent client, keeps guests playable', async (t) => {
  const f = await create(t);
  for (const path of ['/', '/zh/', '/v1/me', '/v1/callback/google', '/_shelf/v1/orbit', '/account.js'])
    assert.equal((await f(path)).status, 403);
  assert.equal((await f('/_preview', {}, 'key=wrong')).status, 403);
  const check = await f('/_preview', { 'X-Preview-Form': '1' }, 'key=' + preview);
  assert.equal(check.status, 204);
  assert.match(check.headers.get('set-cookie'), /HttpOnly; Secure/);
  const gate = ck(check);
  const r = await f('/v1/me', { cookie: gate });
  assert.equal(r.status, 200);
  const me = await r.json();
  assert.deepEqual(me.providers, []);
  const cookie = gate + '; ' + ck(r),
    h = { cookie, 'content-type': 'application/json', 'x-csrf-token': me.csrf };
  assert.equal((await f('/v1/login/google', h, '{}')).status, 404);
  assert.equal((await f('/v1/launch', { ...h, origin: 'https://other.invalid' }, '{}')).status, 403);
  const launch = await f('/v1/launch', h, '{"game":"orbit"}');
  assert.equal(launch.status, 200);
  assert.equal((await launch.json()).path, '/play/orbit/');
  assert.deepEqual((await (await f('/v1/me', { cookie })).json()).recent, ['orbit']);
  const socket = await f('/_shelf/v1/orbit', { cookie, upgrade: 'websocket' });
  assert.equal(socket.status, 101);
  const ws = socket.webSocket;
  ws.accept();
  const event = new Promise((resolve) =>
    ws.addEventListener('message', (e) => resolve(JSON.parse(e.data)), {
      once: true,
    }),
  );
  ws.send(JSON.stringify({ op: 'create', size: 2 }));
  assert.equal((await event).seat, 1);
  ws.close();
});
test('private site GitHub exchange, session rotation, history, replay, logout', async (t) => {
  const f = await create(t, {
    OAUTH_ENABLED: '1',
    GITHUB_CLIENT_ID: 'test',
    GITHUB_CLIENT_SECRET: random(),
  });
  const gate = ck(await f('/_preview', {}, 'key=' + preview));
  const r = await f('/v1/me', { cookie: gate });
  const me = await r.json();
  const cookie = gate + '; ' + ck(r),
    h = { cookie, 'content-type': 'application/json', 'x-csrf-token': me.csrf };
  const wrong = await f('/v1/login/github', h, '{}');
  const first = new URL((await wrong.json()).url);
  const bad =
    '/v1/callback/github?code=fixture&iss=https%3A%2F%2Fgithub.com&state=' + first.searchParams.get('state');
  assert.equal((await f(bad, { cookie })).headers.get('location'), '/rooms/?status=retry');
  const start = await f('/v1/login/github', h, '{}');
  assert.equal(start.status, 200);
  const u = new URL((await start.json()).url);
  const cb =
    '/v1/callback/github?code=fixture&iss=https%3A%2F%2Fgithub.com%2Flogin%2Foauth&state=' +
    u.searchParams.get('state');
  const auth = await f(cb, { cookie });
  assert.equal(auth.headers.get('location'), '/rooms/?status=ok');
  assert.equal((await f(cb, { cookie })).headers.get('location'), '/rooms/?status=retry');
  const active = gate + '; ' + ck(auth);
  assert.notEqual(active, cookie);
  const user = await (await f('/v1/me', { cookie: active })).json();
  assert.equal(user.user.provider, 'github');
  assert.notEqual(user.user.name, 'do-not-store');
  const headers = { ...h, cookie: active, 'x-csrf-token': user.csrf };
  assert.equal((await f('/v1/launch', headers, '{"game":"lights"}')).status, 200);
  assert.equal((await f('/v1/logout', headers, '{}')).status, 200);
  assert.equal((await (await f('/v1/me', { cookie: active })).json()).user, null);
});
test('site Google OIDC verifies a signed result, rejects nonce mismatch and accepts cancellation', async (t) => {
  const { publicKey, privateKey } = await generateKeyPair('RS256');
  const client = 'stage.apps.googleusercontent.com';
  let nonce;
  const f = await create(
    t,
    {
      OAUTH_ENABLED: '1',
      GOOGLE_CLIENT_ID: client,
      GOOGLE_CLIENT_SECRET: random(),
    },
    async (req) => {
      if (req.url === 'https://www.googleapis.com/oauth2/v3/certs')
        return Response.json({
          keys: [
            {
              ...(await exportJWK(publicKey)),
              kid: 'test',
              alg: 'RS256',
              use: 'sig',
            },
          ],
        });
      assert.equal(req.url, 'https://oauth2.googleapis.com/token');
      const id_token = await new SignJWT({ nonce })
        .setProtectedHeader({ alg: 'RS256', kid: 'test' })
        .setIssuer('https://accounts.google.com')
        .setSubject('user123')
        .setAudience(client)
        .setIssuedAt()
        .setExpirationTime('2m')
        .sign(privateKey);
      return Response.json({
        id_token,
        access_token: random(),
        token_type: 'Bearer',
      });
    },
  );
  const gate = ck(await f('/_preview', {}, 'key=' + preview));
  const init = await f('/v1/me', { cookie: gate });
  const cookie = gate + '; ' + ck(init),
    csrf = (await init.json()).csrf;
  for (const mode of ['cancel', 'retry', 'ok']) {
    const start = await f(
      '/v1/login/google',
      { cookie, 'content-type': 'application/json', 'x-csrf-token': csrf },
      '{}',
    );
    const u = new URL((await start.json()).url);
    assert.equal(u.searchParams.get('redirect_uri'), origin + '/v1/callback/google');
    assert.equal(u.searchParams.get('scope'), 'openid');
    nonce = mode === 'retry' ? random() : u.searchParams.get('nonce');
    const callback =
      '/v1/callback/google?state=' +
      u.searchParams.get('state') +
      (mode === 'cancel' ? '&error=access_denied' : '&code=fixture');
    const result = await f(callback, { cookie });
    assert.equal(result.headers.get('location'), '/rooms/?status=' + mode);
    if (mode !== 'ok') assert.equal(result.headers.get('set-cookie'), null);
    else {
      const active = gate + '; ' + ck(result);
      const user = await (await f('/v1/me', { cookie: active })).json();
      assert.equal(user.user.provider, 'google');
      assert.equal(
        (
          await f(
            '/v1/launch',
            {
              cookie: active,
              'content-type': 'application/json',
              'x-csrf-token': user.csrf,
            },
            '{"game":"orbit"}',
          )
        ).status,
        200,
      );
      assert.deepEqual((await (await f('/v1/me', { cookie: active })).json()).recent, ['orbit']);
    }
  }
});
test('expired previews stop at the outer gate', async (t) => {
  const f = await create(t, { PREVIEW_UNTIL: '1' });
  for (const path of ['/zh/', '/_preview', '/v1/me', '/play/orbit/', '/_shelf/v1/comet'])
    assert.equal((await f(path)).status, 503);
});

test('production stays closed until ready and refuses preview credentials', async (t) => {
  const config = { MODE: 'gameshelf-production' };
  const closed = await create(t, config);
  assert.equal((await closed('/health')).status, 200);
  assert.equal((await closed('/v1/me')).status, 503);
  const mixed = await create(t, {
    ...config,
    READY: '1',
    PREVIEW_KEY: preview,
  });
  assert.equal((await mixed('/v1/me')).status, 503);
});
test('Pages login with credentialed CORS and game sockets isolated on play', async (t) => {
  const f = await create(t, {
    MODE: 'gameshelf-production',
    READY: '1',
    OAUTH_ENABLED: '1',
    GITHUB_CLIENT_ID: 'test',
    GITHUB_CLIENT_SECRET: random(),
  });
  assert.equal((await f('/_preview')).status, 404);
  const denied = await f('/v1/me', { origin });
  assert.equal(denied.status, 403);
  assert.equal(denied.headers.has('access-control-allow-origin'), false);
  const preflight = await f('/v1/login/github', {}, undefined, 'OPTIONS');
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get('access-control-allow-origin'), site);
  assert.match(preflight.headers.get('access-control-allow-headers'), /X-CSRF-Token/i);
  const r = await f('/v1/me');
  assert.equal(r.headers.get('access-control-allow-credentials'), 'true');
  const cookie = ck(r);
  const h = {
    cookie,
    'content-type': 'application/json',
    'x-csrf-token': (await r.json()).csrf,
  };
  const start = await f('/v1/login/github', h, '{}');
  const u = new URL((await start.json()).url);
  assert.equal(u.searchParams.get('redirect_uri'), service + '/v1/callback/github');
  const auth = await f('/v1/callback/github?code=fixture&state=' + u.searchParams.get('state'), {
    cookie,
    origin: 'https://github.com',
  });
  assert.equal(auth.headers.get('location'), site + '/rooms/?status=ok');
  const active = ck(auth);
  const user = await (await f('/v1/me', { cookie: active })).json();
  assert.equal(user.user.provider, 'github');
  const headers = { ...h, cookie: active, 'x-csrf-token': user.csrf };
  assert.equal((await f('/v1/launch', headers, '{"game":"orbit"}')).status, 200);
  const socket = { cookie: active, upgrade: 'websocket' };
  assert.equal((await f('/_shelf/v1/orbit', socket)).status, 403);
  const ws = await f('/_shelf/v1/orbit', { ...socket, origin: service });
  assert.equal(ws.status, 101);
  ws.webSocket.accept();
  ws.webSocket.close();
  assert.equal((await f('/v1/delete', headers, '{}')).status, 403);
  assert.equal((await f('/v1/delete', headers, '{"confirm":true}')).status, 200);
  const removed = await (await f('/v1/me', { cookie: active })).json();
  assert.equal(removed.user, null);
  assert.deepEqual(removed.recent, []);
  assert.equal((await f('/v1/logout', headers, '{}')).status, 200);
});
