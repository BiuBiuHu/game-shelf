import test from 'node:test';
import assert from 'node:assert/strict';
import { database } from '../database.mjs';
import { creator } from '../creator.mjs';
import { random } from '../store.mjs';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
test('ownership, operator approval by immutable digest, tampering and revoked role', async (t) => {
  const { store: s, close } = await database();
  const root = await mkdtemp(join(tmpdir(), 'creator-'));
  t.after(async () => {
    await close();
    await rm(root, { recursive: true, force: true });
  });
  const c = creator(s, root);
  async function author() {
    const guest = await s.guest(random());
    const key = await s.login(guest, { provider: 'google', name: 'Artist', subject: random() });
    await assert.rejects(c.create(guest, 'game', 'id'));
    const player = await s.session(key);
    await c.apply(player, 'demo');
    await assert.rejects(c.operate(['grant', player.id, 'self'], player.id));
    await c.operate(['grant', player.id, 'checked']);
    return key;
  }
  const ak = await author(),
    a = await s.session(ak),
    b = await s.session(await author());
  const project = await c.create(a, 'test', 'x');
  assert.equal(project, await c.create(a, 'test', 'x'));
  const file = new File(['<h1>original</h1>'], 'test.html');
  await assert.rejects(c.submit(a, project, file, ''));
  await assert.rejects(c.submit(b, project, file, 'original'));
  await assert.rejects(c.submit(a, 'orbit', file, 'original'));
  const id = await c.submit(a, project, file, 'original');
  assert.equal(id, await c.submit(a, project, file, 'original'));
  assert.equal((await c.list(b)).length, 0);
  await assert.rejects(c.operate(['approve', id, 'self'], a.id));
  await c.operate(['reject', id, 'update license']);
  const next = await c.submit(a, project, file, 'updated');
  await c.operate(['approve', next, 'checked']);
  assert.equal((await c.list(a))[0].state, 'approved');
  const third = await c.submit(a, project, file, 'third');
  const [{ version }] = await c.list(a);
  await writeFile(join(root, third, 'drafts', project, version, 'assets/index.html'), 'changed');
  await assert.rejects(c.operate(['approve', third, 'test']));
  await c.operate(['revoke', a.id, 'expired']);
  await assert.rejects(c.submit(await s.session(ak), project, file, 'new'));
  await assert.rejects(c.operate(['approve', third, 'test']));
  await c.operate(['freeze', a.id, 'test hold']);
  assert.equal(await s.session(ak), null);
  const guest = await s.guest(random());
  await assert.rejects(s.login(guest, a));
  await c.operate(['unfreeze', a.id, 'rechecked']);
  const k = await s.login(guest, a);
  assert.equal((await s.session(k)).role, 'player');
  assert.equal((await c.operate(['audit']))[0].action, 'unfreeze');
});
