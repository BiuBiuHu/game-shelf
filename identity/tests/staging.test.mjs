import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { pilot, origin } from './pilot.mjs';
let lab;
before(async () => {
  lab = await pilot();
});
after(async () => {
  await lab?.close();
});
const cookie = (r) => r.headers.get('set-cookie')?.split(';')[0];
const to = (r) => r.headers.get('location');
async function start(name, mode) {
  const r = await lab.fetch('/v1/me'),
    key = cookie(r),
    { csrf } = await r.json();
  const auth = await lab.fetch('/v1/login/' + name, key, { csrf });
  assert.equal(auth.status, 303);
  return { key, csrf, cb: lab.grant(to(auth), mode) };
}
test('Access assertion, fixed host, guard row and same-origin POST are mandatory', async () => {
  assert.equal((await lab.fetch('/', '', undefined, '')).status, 403);
  assert.equal((await lab.fetch('/', '', undefined, await lab.assertion('tester', 'other'))).status, 403);
  assert.equal((await lab.fetch('https://wrong.invalid/')).status, 403);
  const r = await lab.fetch('/v1/me');
  assert.equal(r.status, 200);
  assert.match(r.headers.get('set-cookie'), /HttpOnly; Secure; Path=\/; SameSite=Lax/);
  const { csrf } = await r.json();
  assert.equal(
    (await lab.fetch('/v1/login/github', cookie(r), { csrf }, undefined, 'https://wrong.invalid')).status,
    403,
  );
  assert.equal((await lab.fetch('/v1/login/github', cookie(r), { csrf: 'bad' })).status, 403);
  assert.equal((await lab.fetch('/v1/projects')).status, 404);
  await lab.db.exec("UPDATE pilot_guard SET origin='other'");
  assert.equal((await lab.fetch('/')).status, 503);
  await lab.db.prepare('UPDATE pilot_guard SET origin=?').bind(origin).run();
});
test('Google and GitHub stable separate subjects, cross-browser recovery, rotation, single use, logout', async () => {
  const ids = [];
  for (const name of ['google', 'github', 'google']) {
    const { key, cb } = await start(name);
    assert.equal(to(await lab.fetch(cb, key, undefined, await lab.assertion('someone'))), '/?status=retry');
    const replies = await Promise.all([lab.fetch(cb, key), lab.fetch(cb, key)]);
    assert.deepEqual(replies.map(to).sort(), ['/?status=ok', '/?status=retry']);
    const session = cookie(replies.find(cookie));
    assert.notEqual(key, session);
    const me = async (k, who) => (await lab.fetch('/v1/me', k, undefined, who)).json();
    assert.equal((await me(key)).user, null);
    assert.equal((await me(session, await lab.assertion('someone'))).user, null);
    const { user, csrf } = await me(session);
    assert.equal(user.provider, name);
    ids.push(user.player);
    const html = await (await lab.fetch('/', session)).text();
    assert(html.includes(user.player) && !html.includes('never-show'));
    const row = await lab.db.prepare('SELECT * FROM pilot_sessions WHERE player IS NOT NULL').first();
    assert.equal(row.verifier, null);
    assert.equal(row.nonce, null);
    assert.equal(row.hash, null);
    assert.equal(to(await lab.fetch('/v1/logout', session, { csrf })), '/?status=out');
    assert.equal((await me(session)).user, null);
  }
  assert.equal(ids[0], ids[2]);
  assert.notEqual(ids[0], ids[1]);
});
test('cancel, bad signature/nonce/audience, expanded grants, outage and redirects do not log in', async () => {
  for (const mode of ['cancel', 'signature', 'nonce', 'aud', 'extra', 'outage', 'redirect']) {
    const { key, cb } = await start(mode === 'extra' ? 'github' : 'google', mode);
    const r = await lab.fetch(cb, key);
    assert.equal(to(r), mode === 'cancel' ? '/?status=cancel' : '/?status=retry');
    assert(!cookie(r));
  }
  assert(!lab.requests.some((url) => url.includes('wrong.invalid')));
  assert.equal((await lab.db.prepare('SELECT count(*) n FROM pilot_sessions').first()).n, 0);
});
test('expiry, wrong provider, replaced flow, duplicate state/code and quota cap', async () => {
  const { key, csrf, cb } = await start('github');
  const again = lab.grant(to(await lab.fetch('/v1/login/github', key, { csrf })));
  for (const bad of [cb, again + '&state=extra', again.replace('callback/github', 'callback/google')])
    assert.equal(to(await lab.fetch(bad, key)), '/?status=retry');
  await lab.db.exec('UPDATE pilot_sessions SET expires=0');
  assert.equal(to(await lab.fetch(again, key)), '/?status=retry');
  const dup = await start('github');
  assert.equal(to(await lab.fetch(dup.cb + '&code=extra', dup.key)), '/?status=retry');
  await lab.db.exec('UPDATE pilot_quota SET used=39');
  await start('google');
  assert.equal((await lab.fetch('/v1/login/github', key, { csrf })).status, 429);
});
test('closed pilot, expired window or missing client fails before Access or database I/O', async () => {
  const { default: worker } = await import('../staging/worker.mjs');
  const cfg = {
    MODE: 'identity-staging',
    ENABLED: '1',
    WINDOW_START_MS: String(Date.now()),
    GOOGLE_CLIENT_ID: 'google',
    GOOGLE_CLIENT_SECRET: 'google',
    GITHUB_CLIENT_ID: 'github',
    GITHUB_CLIENT_SECRET: 'github',
    STAGING_ORIGIN: origin,
    ACCESS_ISSUER: 'https://test-team.cloudflareaccess.com',
    ACCESS_AUD: 'c'.repeat(64),
    SESSION_SECRET: 'k'.repeat(43),
    EPOCH: 'e'.repeat(20),
    PILOT_DB: {},
  };
  const run = async (edit) => (await worker.fetch(new Request(origin), { ...cfg, ...edit })).status;
  assert.equal(await run({}), 403);
  for (const edit of [
    { MODE: 'production' },
    { ENABLED: '0' },
    { WINDOW_START_MS: String(Date.now() - 3600000) },
    { WINDOW_START_MS: String(Date.now() + 60000) },
    { GITHUB_CLIENT_SECRET: '' },
    { GOOGLE_CLIENT_ID: 'bad\n' },
    { STAGING_ORIGIN: 'https://wrong.invalid' },
    { PILOT_DB: null },
  ])
    assert.equal(await run(edit), 503);
});
