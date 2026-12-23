import test from 'node:test';
import assert from 'node:assert/strict';
import { database } from '../database.mjs';
import { mockProviders } from '../mock.mjs';
import { random } from '../store.mjs';
const hub = 'https://id.localhost:8790';
test('provider, state, PKCE, nonce, consumption, rotation and two-device recovery', async (t) => {
  let now = Date.now();
  const { store: s, close } = await database(null, () => now);
  t.after(close);
  const providers = await mockProviders(hub, 'https://login.localhost:8791');
  async function setup(name) {
    const key = random(),
      guest = await s.guest(key),
      p = providers.get(name),
      f = await p.begin();
    await s.start(guest, name, f);
    const url = p.grant(f.url.searchParams, 'a');
    return { key, guest, p, f, url };
  }
  const ids = [];
  for (const provider of ['google', 'github', 'google']) {
    const { key, guest, p, f, url } = await setup(provider);
    await assert.rejects(s.consume(await s.guest(random()), provider, f.state));
    await assert.rejects(s.consume(guest, 'other', f.state));
    const attempts = await Promise.allSettled([1, 2].map(() => s.consume(guest, provider, f.state)));
    assert.equal(attempts.filter((v) => v.status === 'fulfilled').length, 1);
    const flow = attempts.find((v) => v.status === 'fulfilled').value;
    const identity = await p.finish(url, flow);
    await assert.rejects(p.finish(url, flow));
    const k = await s.login(guest, { provider, ...identity });
    assert.equal(await s.session(key), null);
    const me = await s.session(k);
    assert.equal(me.name, '星野');
    ids.push(me.id);
  }
  assert.equal(ids[0], ids[2]);
  assert.notEqual(ids[0], ids[1]);
  for (const field of ['nonce', 'verifier', 'hash']) {
    const { guest, p, f, url } = await setup('google');
    const flow = await s.consume(guest, 'google', f.state);
    await assert.rejects(p.finish(url, { ...flow, [field]: 'wrong' }));
  }
  const { guest, f } = await setup('github');
  now += 300000;
  await assert.rejects(s.consume(guest, 'github', f.state));
});
