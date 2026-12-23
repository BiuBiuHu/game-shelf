import { readFileSync } from 'node:fs';
import { createHmac } from 'node:crypto';
import { random, Problem, requireThat } from './store.mjs';

const send = (r, data, code = 200) => {
  r.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' });
  r.end(JSON.stringify(data));
};
const redirect = (r, to) => {
  r.writeHead(303, { Location: String(to) });
  r.end();
};
const page = (r, html) => {
  r.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  r.end(html);
};
const cookie = (r, key, ttl = 2592000) =>
  r.setHeader(
    'Set-Cookie',
    '__Host-gs=' + key + '; Max-Age=' + ttl + '; Path=/; HttpOnly; Secure; SameSite=Lax',
  );
const read = async (req, max) => {
  const size = Number(req.headers['content-length'] || 0);
  requireThat(size <= max, 413, '文件过大');
  const chunks = [];
  let n = 0;
  for await (const chunk of req) {
    n += chunk.length;
    requireThat(n <= max, 413, '文件过大');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
};
const readJSON = async (req) => {
  requireThat(req.headers['content-type'] === 'application/json', 400, '请求格式错误');
  try {
    return JSON.parse(await read(req, 4096));
  } catch {
    throw new Problem(400, '请求格式错误');
  }
};
const web = new Map([
  ['/', ['index.html', 'text/html']],
  ['/art.js', ['art.js', 'text/javascript']],
  ['/app.js', ['app.js', 'text/javascript']],
  ['/style.css', ['style.css', 'text/css']],
  ['/mark.svg', ['../../assets/game-shelf-mark.svg', 'image/svg+xml']],
]);
function security(res, targets) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'none'; script-src 'self'; connect-src 'self'; style-src 'self'; img-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self' " +
      targets,
  );
  res.setHeader('Referrer-Policy', 'strict-origin');
  res.setHeader('X-Content-Type-Options', 'nosniff');
}
function protect(fn) {
  return async (req, res) => {
    try {
      await fn(req, res);
    } catch (e) {
      if (!res.headersSent)
        send(res, { error: e instanceof Problem ? e.message : '服务暂时不可用' }, e.status || 500);
      if (!(e instanceof Problem)) console.error('local request failed:', e.name);
    }
  };
}
export function hubHandler({
  hub,
  login,
  games,
  providers,
  store: s,
  creator,
  enabled = true,
  integrated = false,
}) {
  const back = integrated ? '/rooms/?status=' : '/?status=';
  const seed = random();
  const csrf = (k) => createHmac('sha256', seed).update(k).digest('base64url');
  const origins = games.map((g) => g.origin).join(' ');
  return protect(async (req, res) => {
    security(res, origins);
    const u = new URL(req.url, hub);
    requireThat('https://' + req.headers.host === hub && u.origin === hub);
    const path = u.pathname;
    if (req.method === 'GET' && web.has(path)) {
      const [file, type] = web.get(path);
      res.writeHead(200, { 'Content-Type': type + '; charset=utf-8' });
      return res.end(readFileSync(new URL('./web/' + file, import.meta.url)));
    }
    let key = /(?:^|; )__Host-gs=([\w-]{43})(?:;|$)/.exec(req.headers.cookie || '')?.[1];
    const cb = path.match(/^\/v1\/callback\/(google|github)$/);
    if (cb && req.method === 'GET') {
      try {
        requireThat(enabled && key);
        const provider = cb[1];
        const flow = await s.exclusive(async () =>
          s.consume(await s.session(key), provider, u.searchParams.get('state')),
        );
        if (u.searchParams.has('error')) return redirect(res, back + 'cancel');
        const user = await providers.get(provider).finish(u, flow);
        const newKey = await s.exclusive(async () => {
          const guest = await s.session(key);
          requireThat(guest && guest.hash === flow.session);
          return s.login(guest, { provider, ...user });
        });
        cookie(res, newKey);
        return redirect(res, back + 'ok');
      } catch {
        return redirect(res, back + 'retry');
      }
    }
    if (req.method === 'GET' && path === '/v1/me') {
      return s.exclusive(async () => {
        let person = key ? await s.session(key) : null;
        if (!key) {
          key = random();
          cookie(res, key);
        }
        const recent = person ? await s.history(person.id) : [];
        const pending = person?.source ? await s.history(person.source) : [];
        send(res, {
          csrf: csrf(key),
          enabled,
          local: true,
          providers: enabled ? [...providers.keys()] : [],
          games: games.map(({ game, origin }) => ({ game, origin })),
          recent,
          pending,
          track: person?.track !== 0,
          user: person?.provider
            ? { name: person.name, provider: person.provider, role: person.role, note: person.note }
            : null,
          projects: person?.provider ? await creator.list(person) : [],
        });
      });
    }
    requireThat(
      req.method === 'POST' && req.headers.origin === hub && key && req.headers['x-csrf-token'] === csrf(key),
    );
    const upload = path.match(/^\/v1\/projects\/([a-z0-9-]{1,40})\/versions$/);
    let data;
    if (upload) {
      const pre = await s.session(key);
      requireThat(enabled && pre?.role === 'creator');
      requireThat(req.headers['content-type']?.startsWith('multipart/form-data;'), 400, '上传格式错误');
      const body = await read(req, 50 * 1024 ** 2 + 16384);
      try {
        data = await new Request(u, {
          method: 'POST',
          body,
          headers: { 'Content-Type': req.headers['content-type'] },
        }).formData();
      } catch {
        throw new Problem(400, '上传格式错误');
      }
    } else data = await readJSON(req);
    await s.exclusive(async () => {
      let person = await s.session(key);
      const loginPath = path.match(/^\/v1\/login\/(google|github)$/);
      if (!person && (loginPath || path === '/v1/launch' || path === '/v1/preferences')) {
        key = random();
        person = await s.guest(key);
        cookie(res, key);
      }
      requireThat(person, 401, '登录已过期，请刷新');
      if (path === '/v1/logout') {
        await s.logout(person);
        cookie(res, '', 0);
      } else if (path === '/v1/launch') {
        const g = games.find((x) => x.game === data.game);
        requireThat(g, 404, '未登记的作品');
        requireThat(enabled || !person.provider, 503, '账号启动已暂停');
        const ticket = await s.launch(person, g.game, g.scope);
        return send(res, { origin: g.origin, ticket });
      } else if (path === '/v1/preferences') await s.preferences(person, data.action);
      else {
        requireThat(enabled, 503, '账号功能暂时关闭');
        if (loginPath) {
          const provider = loginPath[1],
            flow = await providers.get(provider).begin();
          await s.start(person, provider, flow);
          return send(res, { url: flow.url.href });
        }
        if (path === '/v1/imports') await s.importHistory(person, data.accept === true);
        else if (path === '/v1/creator-applications') await creator.apply(person, data.note);
        else if (path === '/v1/projects')
          return send(res, { id: await creator.create(person, data.title, data.idem) });
        else if (upload)
          return send(res, {
            id: await creator.submit(person, upload[1], data.get('file'), data.get('rights')),
          });
        else throw new Problem(404, '操作不存在');
      }
      send(res, { ok: true });
    });
  });
}

export function loginHandler(login, hub, providers) {
  return protect(async (req, res) => {
    security(res, hub);
    const u = new URL(req.url, login);
    requireThat('https://' + req.headers.host === login && u.origin === login);
    const provider = u.pathname.match(/^\/(google|github)\/authorize$/)?.[1];
    requireThat(providers.has(provider));
    if (req.method === 'POST') {
      requireThat(req.headers.origin === login);
      const who = new URLSearchParams(String(await read(req, 256))).get('who');
      return redirect(res, providers.get(provider).grant(u.searchParams, who));
    }
    requireThat(req.method === 'GET');
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self' " +
        hub +
        "; style-src 'unsafe-inline'",
    );
    page(
      res,
      `<!doctype html><html lang="zh-CN"><meta charset="UTF-8"><meta name="viewport" content="width=device-width"><title>本地测试身份</title>
   <style>body{background:#17142b;color:white;font:16px system-ui}main{max-width:360px;margin:12vh auto;padding:28px}small{color:#a9edcc}button{background:#312d50;color:white;display:block;border-radius:14px;border:1px solid #68617f;padding:18px;text-align:left;width:100%;font:inherit;margin:12px 0;cursor:pointer}button:hover{background:#554285}p{line-height:1.7;color:#bebad2}</style>
   <main><small>GAME SHELF　/　本机测试</small><h1>选择测试身份</h1><p>模拟 ${provider === 'google' ? 'Google' : 'GitHub'} 授权。无需密码，不会访问真实账号。</p>
   <form method="post"><button name="who" value="a">星野　·　测试玩家 A</button><button name="who" value="b">小满　·　测试玩家 B</button><button name="who" value="cancel">取消授权</button></form></main></html>`,
    );
  });
}
