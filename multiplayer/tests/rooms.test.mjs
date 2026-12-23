import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import WebSocket from 'ws';
import { serve } from '../local.mjs';

const root = mkdtempSync(join(tmpdir(), 'shelf-test-'));
let runtime;
before(async () => {
  const cli = (...args) =>
    execFileSync('python3', ['../hosting/hostctl.py', '--root', root, ...args], {
      encoding: 'utf8',
    }).trim();
  const game = 'testing';
  const version = cli(
    'intake',
    game,
    '../hosting/fixtures/tap-stars.html',
    '--rights',
    'original',
    '--author',
    'shelf',
  );
  cli('approve', game, version, '--review', 'test fixture');
  runtime = await serve({ root, game, version, online: true, port: 8891 });
});
after(async () => {
  await runtime?.close();
  rmSync(root, { recursive: true, force: true });
});

function socket(t, origin = runtime.origin) {
  const ws = new WebSocket(runtime.origin.replace('http', 'ws') + '/_shelf/v1', {
    origin,
    lookup: (_, options, cb) => cb(null, [{ address: '127.0.0.1', family: 4 }]),
  });
  t.after(() => ws.close());
  return ws;
}

async function connect(t) {
  const ws = socket(t);
  const queue = [],
    waiting = [];
  ws.on('message', (data) => {
    const msg = JSON.parse(data);
    if (waiting.length) waiting.shift()(msg);
    else queue.push(msg);
  });
  await once(ws, 'open');
  const next = (ms = 3000) =>
    queue.length
      ? Promise.resolve(queue.shift())
      : new Promise((resolve, reject) => {
          const timeout = setTimeout(() => reject(new Error('server did not reply')), ms);
          waiting.push((msg) => {
            clearTimeout(timeout);
            resolve(msg);
          });
        });
  const call = (op, fields = {}) => {
    ws.send(JSON.stringify({ op, ...fields }));
    return next();
  };
  return { ws, next, call };
}

test('reject a foreign origin before upgrade', async (t) => {
  const ws = socket(t, 'http://another.localhost:8891');
  const error = await new Promise((resolve) => ws.once('error', resolve));
  assert.match(error.message, /403/);
});
test('private join, ordered relay, paused peer, scoped reconnect and exit', async (t) => {
  const a = await connect(t),
    b = await connect(t),
    c = await connect(t);
  assert.equal((await a.call('create', { size: 9 })).code, 'bad_options');
  const { code, ticket } = await a.call('create');
  assert.equal((await a.call('event', { data: 1 })).code, 'not_ready');
  assert.equal((await b.call('join', { code })).seat, 2);
  assert.equal((await a.next()).started, true);
  assert.equal((await c.call('join', { code })).code, 'unavailable');
  assert.equal((await b.call('cancel')).code, 'already_started');
  const move = await a.call('event', { data: 3, seat: 2 });
  assert.deepEqual(move, { type: 'event', seq: 1, seat: 1, data: 3 });
  assert.deepEqual(await b.next(), move);
  a.ws.close();
  assert.equal((await b.next()).players[0].online, false);
  assert.equal((await b.call('event', { data: 1 })).code, 'not_ready');
  assert.equal((await c.call('rejoin', { code, ticket: 'invalid' })).code, 'bad_ticket');
  const resumed = await c.call('rejoin', { code, ticket });
  assert.equal(resumed.seat, 1);
  assert.deepEqual(resumed.history, [move]);
  assert.notEqual(resumed.ticket, ticket);
  const d = await connect(t);
  assert.equal((await d.call('rejoin', { code, ticket })).code, 'bad_ticket');
  assert.equal((await b.next()).players[0].online, true);
  assert.equal((await b.call('leave')).reason, 'left');
  assert.equal((await c.next()).reason, 'left');
  assert.equal((await c.call('rejoin', { code, ticket })).code, 'room_missing');
});
test('compatible public queues only, cancellation, no private join', async (t) => {
  const a = await connect(t),
    b = await connect(t);
  const first = await a.call('match', { region: 'eu' });
  assert.equal((await b.call('join', { code: first.code })).code, 'unavailable');
  for (const options of [{ region: 'us' }, { region: 'eu', size: 3 }, { region: 'eu', mode: 'fast' }]) {
    const second = await b.call('match', options);
    assert.notEqual(second.code, first.code);
    assert.equal(second.started, false);
    assert.equal((await b.call('cancel')).reason, 'cancelled');
  }
  assert.equal((await b.call('match', { region: 'eu' })).code, first.code);
  assert.equal((await a.next()).started, true);
});
test('frame size, malformed payload, rate limit', async (t) => {
  const a = await connect(t);
  a.ws.send('invalid');
  assert.equal((await a.next()).code, 'bad_request');
  a.ws.send('星'.repeat(400));
  assert.equal((await once(a.ws, 'close'))[0], 4009);
  const b = await connect(t);
  for (let i = 0; i < 32; i++) b.ws.send('{}');
  assert.equal((await once(b.ws, 'close'))[0], 4008);
});

test('eight guests race to fill one room without conflicting seats', async (t) => {
  const guests = await Promise.all(Array.from({ length: 8 }, () => connect(t)));
  const replies = await Promise.all(guests.map((g) => g.call('match', { size: 8 })));
  assert.equal(new Set(replies.map((r) => r.code)).size, 1);
  assert.equal(new Set(replies.map((r) => r.seat)).size, 8);
  assert.equal(replies.filter((r) => r.started).length, 1);
  assert.equal(replies.find((r) => r.started).players.length, 8);
});

if (process.env.SHELF_TEST_EXPIRY === '1') {
  test('real alarms expire disconnected seats and an empty queue', { timeout: 110000 }, async (t) => {
    const a = await connect(t),
      b = await connect(t),
      c = await connect(t);
    await c.call('match');
    const { code, ticket } = await a.call('create');
    await b.call('join', { code });
    await a.next();
    a.ws.close();
    assert.equal((await b.next()).players[0].online, false);
    assert.equal((await b.next(42000)).reason, 'expired');
    const d = await connect(t);
    assert.equal((await d.call('rejoin', { code, ticket })).code, 'room_missing');
    assert.equal((await c.next(72000)).reason, 'timeout');
  });
}
