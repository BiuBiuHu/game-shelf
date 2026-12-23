import { random, requireThat, Problem } from './store.mjs';
import { execFile } from 'node:child_process';
import { mkdir, writeFile, unlink, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

function clean(v, max) {
  requireThat(typeof v === 'string' && v.trim() && v.length <= max, 400, '请检查输入内容与长度');
  return v.trim();
}
export function creator(store, root) {
  const s = store;
  const audit = (actor, action, target, note) => [
    'INSERT INTO audit(actor,action,target,note,created) VALUES(?,?,?,?,?)',
    actor,
    action,
    target,
    note,
    s.clock(),
  ];
  const owner = async (person, id) => {
    const project = await s.one('SELECT * FROM projects WHERE owner=? AND id=?', person.id, id);
    requireThat(project, 404, '作品不存在');
    return project;
  };
  function validate(dir, id, user, file, rights, version) {
    return new Promise((resolve, reject) => {
      const p = execFile(
        'python3',
        ['-I', fileURLToPath(new URL('./ingest.py', import.meta.url)), ...(version ? [version] : [])],
        { timeout: 15000 },
        (err, out) => (err ? reject(new Problem(400, '作品包或许可校验未通过')) : resolve(out.trim())),
      );
      p.stdin.on('error', () => reject(new Problem(400, '无法读取作品包')));
      p.stdin.end(JSON.stringify([dir, id, user, file, rights]));
    });
  }
  return {
    async apply(person, note) {
      requireThat(person.provider && ['player', 'returned'].includes(person.role));
      note = clean(note, 300);
      await s.batch(
        ["UPDATE people SET role='pending',note=? WHERE id=?", note, person.id],
        audit(person.id, 'apply', person.id, note),
      );
    },
    async create(person, title, idem) {
      requireThat(person.role === 'creator');
      title = clean(title, 60);
      idem = clean(idem, 80);
      const prev = await s.one('SELECT id,title FROM projects WHERE owner=? AND idem=?', person.id, idem);
      if (prev) {
        requireThat(prev.title === title, 409, '重复的提交编号');
        return prev.id;
      }
      const id = 'g-' + random().slice(0, 24).toLowerCase().replaceAll('_', '-');
      await s.batch(
        ['INSERT INTO projects VALUES(?,?,?,?)', id, person.id, title, idem],
        audit(person.id, 'create', id, title),
      );
      return id;
    },
    async list(person) {
      return s.all(
        'SELECT p.id,p.title,b.id AS build,b.version,b.state,b.note FROM projects p LEFT JOIN builds b ON b.id=(SELECT id FROM builds WHERE project=p.id ORDER BY created DESC,rowid DESC LIMIT 1) WHERE owner=? ORDER BY p.rowid DESC',
        person.id,
      );
    },
    async submit(person, project, file, rights) {
      requireThat(person.role === 'creator');
      await owner(person, project);
      rights = clean(rights, 1000);
      const suffix = file?.name?.match(/\.(zip|html?)$/i)?.[0];
      requireThat(
        suffix && file.size > 0 && file.size <= 50 * 1024 ** 2,
        400,
        '请选择不超过 50 MiB 的 HTML 或 ZIP',
      );
      const id = random(),
        dir = join(root, id),
        path = join(dir, 'upload' + suffix);
      await mkdir(dir, { mode: 0o700 });
      let keep = false;
      try {
        await writeFile(path, new Uint8Array(await file.arrayBuffer()), { flag: 'wx', mode: 0o600 });
        const version = await validate(dir, project, person.id, path, rights);
        await unlink(path);
        const prev = await s.one(
          'SELECT id FROM builds WHERE project=? AND version=? AND rights=?',
          project,
          version,
          rights,
        );
        if (prev) return prev.id;
        requireThat(
          !(await s.one("SELECT 1 FROM builds WHERE project=? AND state='pending'", project)),
          409,
          '已有版本等待审核',
        );
        await s.batch(
          [
            'INSERT INTO builds(id,project,version,rights,created) VALUES(?,?,?,?,?)',
            id,
            project,
            version,
            rights,
            s.clock(),
          ],
          audit(person.id, 'submit', id, version),
        );
        keep = true;
        return id;
      } finally {
        if (!keep) await rm(dir, { force: true, recursive: true });
      }
    },
    // Only the owner of the local Unix socket can call this interface.
    async operate([action, target, reason], actor = 'local-reviewer') {
      if (action === 'list')
        return {
          people: await s.all('SELECT id,name,provider,role,note FROM people WHERE provider IS NOT NULL'),
          pending: await s.all(
            "SELECT b.id,p.owner,p.title,b.version,b.rights FROM builds b JOIN projects p ON p.id=b.project WHERE state='pending'",
          ),
        };
      if (action === 'audit') return s.all('SELECT * FROM audit ORDER BY seq DESC LIMIT 50');
      reason = clean(reason, 500);
      if (action === 'freeze' || action === 'unfreeze') {
        const user = await s.one('SELECT role FROM people WHERE id=? AND provider IS NOT NULL', target);
        requireThat(actor !== target && user && (user.role === 'frozen') === (action === 'unfreeze'));
        await s.batch(
          [
            'UPDATE people SET role=?,note=? WHERE id=?',
            action === 'freeze' ? 'frozen' : 'player',
            reason,
            target,
          ],
          ['DELETE FROM sessions WHERE person=?', target],
          audit(actor, action, target, reason),
        );
        return { ok: true };
      }
      const change = {
        grant: ['pending', 'creator'],
        return: ['pending', 'returned'],
        revoke: ['creator', 'revoked'],
      };
      if (Object.hasOwn(change, action)) {
        const [from, to] = change[action];
        requireThat(
          actor !== target && (await s.one('SELECT 1 FROM people WHERE id=? AND role=?', target, from)),
        );
        await s.batch(
          ['UPDATE people SET role=?,note=? WHERE id=?', to, reason, target],
          audit(actor, action, target, reason),
        );
      } else {
        requireThat(['approve', 'reject'].includes(action));
        const b = await s.one(
          "SELECT b.*,p.owner FROM builds b JOIN projects p ON b.project=p.id JOIN people u ON p.owner=u.id WHERE b.id=? AND b.state='pending' AND u.role='creator'",
          target,
        );
        requireThat(b && actor !== b.owner);
        if (action === 'approve')
          await validate(join(root, b.id), b.project, b.owner, null, b.rights, b.version);
        await s.batch(
          [
            'UPDATE builds SET state=?,note=? WHERE id=?',
            action === 'approve' ? 'approved' : 'returned',
            reason,
            target,
          ],
          audit(actor, action, target, reason),
        );
      }
      return { ok: true };
    },
  };
}
