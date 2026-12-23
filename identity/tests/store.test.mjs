import test from 'node:test';
import assert from 'node:assert/strict';
import { database } from '../database.mjs';
import { random, hash } from '../store.mjs';

test('guest upgrade, opt-in merge, scoped single use, expiry, logout and cleanup', async (t) => {
  let now = Date.now();
  const { store: s, close } = await database(null, () => now);
  t.after(close);
  const profile = { name: '星野', subject: '101', provider: 'google' };
  const guest = await s.guest(random());
  await s.launch(guest, 'orbit', 'a');
  const key = await s.login(guest, profile),
    a = await s.session(key);
  assert.equal(a.id, guest.id);
  assert.deepEqual(await s.history(a.id), ['orbit']);
  async function older() {
    const b = await s.guest(random());
    await s.launch(b, 'orbit', 'a');
    now += 10;
    await s.launch(b, 'comet', 'b');
    return s.login(b, profile);
  }
  const skipped = await older();
  await s.importHistory(await s.session(skipped), false);
  assert.deepEqual(await s.history(a.id), ['orbit']);
  const other = await older();
  await s.importHistory(await s.session(other), true);
  await s.importHistory(await s.session(other), true);
  assert.deepEqual(await s.history(a.id), ['comet', 'orbit']);
  const stale = await older();
  await s.preferences(a, 'clear');
  await s.importHistory(await s.session(stale), true);
  await s.preferences(a, 'pause');
  await s.launch(await s.session(key), 'orbit', 'a');
  assert.deepEqual(await s.history(a.id), []);
  await s.preferences(a, 'resume');
  const ticket = await s.launch(a, 'orbit', 'a');
  await assert.rejects(s.redeem('b', ticket));
  const play = await s.redeem('a', ticket);
  await assert.rejects(s.redeem('a', ticket));
  await assert.rejects(s.resolve('b', hash(play)));
  assert.notEqual(await s.resolve('a', hash(play)), a.id);
  const expired = await s.launch(a, 'orbit', 'a');
  now += 30000;
  await assert.rejects(s.redeem('a', expired));
  await s.logout(a);
  await assert.rejects(s.resolve('a', hash(play)));
  assert.equal((await s.session(other)).id, a.id);
  const g = await s.guest(random());
  now += 7 * 86400000;
  await s.cleanup();
  await s.cleanup();
  assert.equal(await s.one('SELECT 1 FROM people WHERE id=?', g.id), null);
  assert.ok(await s.one('SELECT 1 FROM people WHERE id=?', a.id));
});
