import test from 'node:test';
import assert from 'node:assert/strict';
import { Lobby } from '../../multiplayer/worker.mjs';

function sandbox() {
  const map = new Map(),
    sockets = [];
  const lobby = new Lobby({
    storage: {
      kv: {
        list: () => map.entries(),
        get: (k) => map.get(k),
        put: (k, v) => map.set(k, v),
        delete: (k) => map.delete(k),
      },
      setAlarm() {},
    },
    getWebSockets: (id) => sockets.filter((ws) => !id || ws.meta.id === id),
  });
  function socket(player) {
    const ws = {
      meta: { player, id: crypto.randomUUID(), since: Date.now(), count: 0 },
      readyState: 1,
      frames: [],
      send(raw) {
        this.frames.push(JSON.parse(raw));
      },
      deserializeAttachment() {
        return { ...this.meta };
      },
      serializeAttachment(meta) {
        this.meta = meta;
      },
      call(op, data = {}) {
        lobby.webSocketMessage(this, JSON.stringify({ op, ...data }));
        return this.frames.at(-1);
      },
    };
    sockets.push(ws);
    return ws;
  }
  return { socket, lobby, map };
}
test('seat requires both ticket and scoped player, including after disconnect', () => {
  const { socket, lobby } = sandbox();
  const a = socket('one'),
    b = socket('two');
  const { ticket, code } = a.call('create');
  b.call('join', { code });
  lobby.webSocketClose(a);
  assert.equal(socket('another').call('rejoin', { ticket, code }).code, 'bad_ticket');
  const r = socket('one').call('rejoin', { ticket, code });
  assert.equal(r.seat, 1);
  assert.notEqual(r.ticket, ticket);
  assert.equal(socket('one').call('rejoin', { ticket, code }).code, 'bad_ticket');
});
test('shared per-player budget across sockets, expiry and other players', async () => {
  const { socket, lobby, map } = sandbox();
  for (let n = 0; n < 12; n++) {
    const a = socket('one');
    assert.equal(a.call('match').type, 'room');
    assert.equal(a.call('match').code, 'already_joined');
    assert.equal(a.call('cancel').reason, 'cancelled');
  }
  assert.equal(socket('one').call('create').code, 'rate_limit');
  assert.equal(socket('other').call('create').type, 'room');
  map.get('@one').until = 0;
  await lobby.alarm();
  assert.equal(socket('one').call('create').type, 'room');
});
