import { createHash, randomBytes } from 'node:crypto';
export const random = () => randomBytes(32).toString('base64url');
export const hash = (s) => createHash('sha256').update(s).digest('hex');
const day = 86400000;
export class Problem extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
export function requireThat(ok, status = 403, message = '权限不足') {
  if (!ok) throw new Problem(status, message);
}
// Single local coordinator: serialize read/modify/write decisions, batch durable writes.
export class Store {
  constructor(db, clock = Date.now) {
    this.db = db;
    this.clock = clock;
    this.tail = Promise.resolve();
  }
  exclusive(task) {
    const result = this.tail.then(task);
    this.tail = result.catch(() => {});
    return result;
  }
  stmt(sql, ...args) {
    return this.db.prepare(sql).bind(...args);
  }
  one(sql, ...args) {
    return this.stmt(sql, ...args).first();
  }
  async all(sql, ...args) {
    return (await this.stmt(sql, ...args).all()).results;
  }
  batch(...rows) {
    return this.db.batch(rows.map(([sql, ...args]) => this.stmt(sql, ...args)));
  }
  async session(key) {
    const now = this.clock();
    const s = await this.one(
      'SELECT people.*,s.hash,s.source,s.revision AS base FROM sessions s JOIN people ON s.person=people.id WHERE s.hash=? AND s.idle>? AND s.expires>?',
      hash(key),
      now,
      now,
    );
    if (s && now - s.touched > 60000) await this.batch(['UPDATE people SET touched=? WHERE id=?', now, s.id]);
    if (s)
      await this.stmt(
        'UPDATE sessions SET idle=? WHERE hash=? AND idle<?',
        now + 7 * day,
        s.hash,
        now + 7 * day - 60000,
      ).run();
    return s;
  }
  async guest(key) {
    const now = this.clock(),
      id = random();
    await this.batch(
      ['INSERT INTO people(id,touched) VALUES(?,?)', id, now],
      [
        'INSERT INTO sessions(hash,person,expires,idle) VALUES(?,?,?,?)',
        hash(key),
        id,
        now + 30 * day,
        now + 7 * day,
      ],
    );
    return this.session(key);
  }
  async start(s, provider, { state, verifier, nonce }) {
    requireThat(!s.provider, 409, '请先退出当前账号');
    await this.stmt(
      'INSERT OR REPLACE INTO flows VALUES(?,?,?,?,?,?)',
      hash(state),
      s.hash,
      provider,
      verifier,
      nonce,
      this.clock() + 300000,
    ).run();
  }
  async consume(s, provider, state) {
    requireThat(s && state, 400, '授权已失效');
    const row = await this.one(
      'DELETE FROM flows WHERE hash=? AND session=? AND provider=? AND expires>? RETURNING *',
      hash(state),
      s.hash,
      provider,
      this.clock(),
    );
    requireThat(row, 400, '授权已失效');
    return row;
  }
  async login(s, { provider, subject, name }) {
    requireThat(!s.provider && subject);
    const now = this.clock(),
      key = random();
    const old = await this.one('SELECT * FROM people WHERE provider=? AND subject=?', provider, subject);
    requireThat(old?.role !== 'frozen');
    const id = old?.id ?? s.id;
    const ops = old
      ? [['UPDATE people SET name=?,touched=? WHERE id=?', name, now, id]]
      : [
          [
            'UPDATE people SET name=?,provider=?,subject=?,touched=? WHERE id=?',
            name,
            provider,
            subject,
            now,
            id,
          ],
        ];
    const pending = old && old.track && (await this.one('SELECT 1 FROM recent WHERE person=? LIMIT 1', s.id));
    await this.batch(
      ...ops,
      ['DELETE FROM sessions WHERE hash=?', s.hash],
      [
        'INSERT INTO sessions VALUES(?,?,?,?,?,?)',
        hash(key),
        id,
        now + 30 * day,
        now + 7 * day,
        pending ? s.id : null,
        old?.revision ?? 0,
      ],
    );
    return key;
  }
  async logout(s) {
    await this.stmt('DELETE FROM sessions WHERE hash=?', s.hash).run();
  }
  async history(id) {
    return (
      await this.all('SELECT game FROM recent WHERE person=? ORDER BY launched DESC,game LIMIT 10', id)
    ).map((r) => r.game);
  }
  trim(id) {
    return [
      'DELETE FROM recent WHERE person=? AND game NOT IN (SELECT game FROM recent WHERE person=? ORDER BY launched DESC,game LIMIT 10)',
      id,
      id,
    ];
  }
  async importHistory(s, consent) {
    requireThat(s.provider);
    if (!s.source) return;
    const ops = [];
    if (consent) {
      requireThat(s.track && s.base === s.revision, 409, '记录已更新，请重新确认');
      ops.push(
        [
          'INSERT INTO recent SELECT ?,game,launched FROM recent WHERE person=? ON CONFLICT(person,game) DO UPDATE SET launched=max(launched,excluded.launched)',
          s.id,
          s.source,
        ],
        this.trim(s.id),
      );
    }
    await this.batch(
      ...ops,
      ['UPDATE sessions SET source=NULL WHERE hash=?', s.hash],
      ['DELETE FROM people WHERE id=? AND provider IS NULL', s.source],
    );
  }
  async preferences(s, action) {
    requireThat(['clear', 'pause', 'resume'].includes(action), 400, '未知设置');
    await this.batch(
      [
        'UPDATE people SET track=?, revision=revision+1 WHERE id=?',
        action === 'clear' ? s.track : Number(action === 'resume'),
        s.id,
      ],
      ['UPDATE sessions SET source=NULL WHERE person=?', s.id],
      ...(action === 'clear' ? [['DELETE FROM recent WHERE person=?', s.id]] : []),
    );
  }
  async record(s, game) {
    if (s.track)
      await this.batch(
        ['INSERT OR REPLACE INTO recent VALUES(?,?,?)', s.id, game, this.clock()],
        this.trim(s.id),
      );
  }
  async launch(s, game, scope) {
    const now = this.clock(),
      ops = [];
    if (s.track) ops.push(['INSERT OR REPLACE INTO recent VALUES(?,?,?)', s.id, game, now], this.trim(s.id));
    // Direct guests keep their game-local identity even when the hub is offline.
    const ticket = s.provider ? random() : null;
    if (ticket) ops.push(['INSERT INTO tickets VALUES(?,?,?,?)', hash(ticket), s.hash, scope, now + 30000]);
    if (ops.length) await this.batch(...ops);
    return ticket;
  }
  async redeem(scope, ticket) {
    const now = this.clock(),
      play = random();
    const row = await this.one(
      'DELETE FROM tickets WHERE hash=? AND scope=? AND expires>? RETURNING session',
      hash(ticket),
      scope,
      now,
    );
    requireThat(row);
    const s = await this.one(
      'SELECT 1 FROM sessions WHERE hash=? AND expires>? AND idle>?',
      row.session,
      now,
      now,
    );
    requireThat(s);
    await this.stmt('INSERT INTO plays VALUES(?,?,?,?)', hash(play), row.session, scope, now + 900000).run();
    return play;
  }
  async resolve(scope, digest) {
    const now = this.clock();
    const row = await this.one(
      "SELECT s.person FROM plays p JOIN sessions s ON s.hash=p.session JOIN people u ON u.id=s.person WHERE p.hash=? AND p.scope=? AND p.expires>? AND s.expires>? AND s.idle>? AND u.role!='frozen'",
      digest,
      scope,
      now,
      now,
      now,
    );
    requireThat(row, 401, '登录已失效');
    return hash(scope + '|' + row.person);
  }
  async cleanup() {
    const now = this.clock();
    await this.batch(
      ...['flows', 'plays', 'tickets'].map((t) => ['DELETE FROM ' + t + ' WHERE expires<=?', now]),
      ['DELETE FROM sessions WHERE expires<=? OR idle<=?', now, now],
      [
        'DELETE FROM people WHERE provider IS NULL AND touched<=? AND NOT EXISTS(SELECT 1 FROM sessions WHERE person=people.id)',
        now - 7 * day,
      ],
    );
  }
}
