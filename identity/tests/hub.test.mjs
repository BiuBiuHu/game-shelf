import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { hubHandler } from '../hub.mjs';
import { database } from '../database.mjs';
import { mockProviders } from '../mock.mjs';
import { creator } from '../creator.mjs';

test('HTTP origin, CSRF, identity outage, no open redirects or implicit account creation', async (t) => {
  const { store, close } = await database();
  t.after(close);
  const hub = 'https://id.localhost:8790',
    login = 'https://login.localhost:8791';
  const providers = await mockProviders(hub, login);
  const games = [{ game: 'orbit', scope: 'local-orbit', origin: 'https://orbit.localhost:8787' }];
  const handler = hubHandler({ hub, login, providers, games, store, creator: creator(store, 'unused') });
  // Only the test transport rewrites Host so this test can use an ephemeral port.
  const server = createServer((req, res) => {
    req.headers.host = 'id.localhost:8790';
    return handler(req, res);
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const origin = 'http://127.0.0.1:' + server.address().port;
  const first = await fetch(origin + '/v1/me');
  const init = await first.json();
  const cookie = first.headers.get('set-cookie').split(';')[0];
  assert.match(first.headers.get('set-cookie'), /HttpOnly; Secure; SameSite=Lax/);
  const second = await (await fetch(origin + '/v1/me', { headers: { cookie } })).json();
  assert.equal(second.csrf, init.csrf);
  const post = (path, headers = {}, data = { game: 'orbit' }) =>
    fetch(origin + '/v1/' + path, {
      method: 'POST',
      headers: {
        cookie,
        origin: hub,
        'x-csrf-token': init.csrf,
        'content-type': 'application/json',
        ...headers,
      },
      body: JSON.stringify(data),
    });
  assert.equal((await post('launch', { origin: games[0].origin })).status, 403);
  assert.equal((await post('launch', { 'x-csrf-token': 'invalid' })).status, 403);
  assert.equal((await store.one('SELECT count(*) AS total FROM people')).total, 0);
  const r = await post('launch', {}, { game: 'orbit', returnUrl: 'https://unregistered.invalid' });
  assert.deepEqual(await r.json(), { origin: games[0].origin, ticket: null });
  const fresh = r.headers.get('set-cookie').split(';')[0];
  const me = await (await fetch(origin + '/v1/me', { headers: { cookie: fresh } })).json();
  assert.deepEqual(me.recent, ['orbit']);
  assert.equal((await post('launch', { cookie: fresh })).status, 403);
  const headers = { cookie: fresh, 'x-csrf-token': me.csrf };
  assert.equal((await post('projects', headers, { role: 'creator', title: 'X', idem: '1' })).status, 403);
  assert.equal((await post('launch', headers, { game: 'other' })).status, 404);
  const a = await post('login/github', headers);
  const auth = new URL((await a.json()).url);
  const cb = providers.get('github').grant(auth.searchParams, 'a');
  providers.get('github').finish = async () => {
    throw Error('mock exchange timeout');
  };
  const failed = await fetch(origin + cb.pathname + cb.search, {
    headers: { cookie: fresh },
    redirect: 'manual',
  });
  assert.equal(failed.headers.get('location'), '/?status=retry');
  const after = await (await fetch(origin + '/v1/me', { headers: { cookie: fresh } })).json();
  assert.equal(after.user, null);
  assert.deepEqual(after.recent, ['orbit']);
  assert.equal((await store.one('SELECT count(*) AS total FROM flows')).total, 0);
});
