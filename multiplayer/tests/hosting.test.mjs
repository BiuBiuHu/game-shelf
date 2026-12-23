import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { get } from 'node:http';
import { serve } from '../local.mjs';
import { Lobby } from '../worker.mjs';

function read(origin, path) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, origin);
    get(url, { hostname: '127.0.0.1', headers: { Host: url.host }, agent: false }, (res) => {
      let body = '';
      res.on('data', (chunk) => (body += chunk));
      res.on('end', () => resolve({ body, status: res.statusCode, headers: res.headers }));
    }).on('error', reject);
  });
}

test('approved snapshots, static-only by default, isolate stale tabs on upgrade and rollback', async (t) => {
  const root = mkdtempSync(join(tmpdir(), 'shelf-http-'));
  t.after(() => rmSync(root, { force: true, recursive: true }));
  const cli = (...args) =>
    execFileSync('python3', ['../hosting/hostctl.py', '--root', root, ...args], {
      encoding: 'utf8',
    }).trim();
  const game = 'static-test';
  const versions = ['tap-stars', 'maze'].map((name) => {
    const version = cli(
      'intake',
      game,
      '../hosting/fixtures/' + name + '.html',
      '--author',
      'Shelf',
      '--rights',
      'own fixture',
    );
    cli('approve', game, version, '--review', 'original');
    return version;
  });
  const bodies = [],
    origins = [];
  for (const version of [...versions, versions[0]]) {
    const server = await serve({ root, game, version, port: 8892 });
    try {
      const res = await read(server.origin, '/');
      assert.equal(res.status, 200);
      assert.match(res.headers['x-robots-tag'], /noindex/);
      assert.match(res.headers['content-security-policy'], /connect-src 'self';/);
      for (const path of ['/manifest.json', '/_shelf/v1', '/drafts', '/history.json']) {
        assert.equal((await read(server.origin, path)).status, 404, path);
      }
      if (origins.length) assert.equal((await read(origins.at(-1), '/')).status, 403);
      bodies.push(res.body);
      origins.push(server.origin);
    } finally {
      await server.close();
    }
  }
  assert.notEqual(bodies[0], bodies[1]);
  assert.equal(bodies[0], bodies[2]);
  assert.equal(origins[0], origins[2]);
});

test('alarm purges timed-out queues, expired rooms and abandoned seats, then stops', () => {
  const rooms = new Map();
  const alarms = [];
  const ctx = {
    storage: {
      kv: { list: () => rooms.entries(), delete: (code) => rooms.delete(code) },
      setAlarm: (when) => alarms.push(when),
    },
    getWebSockets: () => [],
  };
  const lobby = new Lobby(ctx);
  const later = Date.now() + 15000;
  for (const [code, started, until, players] of [
    ['queue', false, 1, []],
    ['stale', true, 1, []],
    ['lost', true, later, [{ absentUntil: 1 }]],
    ['valid', true, later, [{ absentUntil: later }]],
  ])
    rooms.set(code, { code, started, until, players });
  lobby.alarm();
  assert.deepEqual([...rooms.keys()], ['valid']);
  assert.equal(alarms.length, 1);
  rooms.clear();
  lobby.alarm();
  assert.equal(alarms.length, 1);
});
