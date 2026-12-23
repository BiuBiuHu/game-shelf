// Loopback-only composition. No provider credentials, remote bindings or cloud writes.
import { mkdirSync, readFileSync, existsSync, writeFileSync, chmodSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { join, resolve } from 'node:path';
import http from 'node:http';
import net from 'node:net';
import { unlinkSync, lstatSync } from 'node:fs';
import https from 'node:https';
import { withCatalog } from './site/local.mjs';
import { database } from './database.mjs';
import { mockProviders } from './mock.mjs';
import { creator } from './creator.mjs';
import { hubHandler, loginHandler } from './hub.mjs';
import { serve, gameOrigin } from '../multiplayer/local.mjs';

process.umask(0o077);
const dir = resolve(process.env.SHELF_STATE || '.local');
const hub = 'https://id.localhost:8790',
  login = 'https://login.localhost:8791';
const socket = join(dir, 'operator.sock');
const enabled = process.env.SHELF_DISABLE_ACCOUNT !== '1';
const privateDir = join(dir, 'submissions');
mkdirSync(privateDir, { recursive: true, mode: 0o700 });
mkdirSync(join(dir, 'fixtures'), { recursive: true, mode: 0o700 });
const here = fileURLToPath(new URL('.', import.meta.url));
const games = JSON.parse(
  execFileSync('python3', [join(here, '../multiplayer/fixtures.py'), join(dir, 'fixtures')], {
    encoding: 'utf8',
  }),
);
for (const g of games) {
  g.origin = gameOrigin(g.game, g.version, g.port, true);
  g.scope = JSON.stringify(['local', g.origin, g.game, g.version]);
}
const files = ['key.pem', 'cert.pem'].map((f) => join(dir, f));
const sans = [hub, login, ...games.map((g) => g.origin)]
  .map((url) => 'DNS:' + new URL(url).hostname)
  .join(',');
if (
  !files.every(existsSync) ||
  !existsSync(join(dir, 'sans')) ||
  readFileSync(join(dir, 'sans'), 'utf8') !== sans ||
  !validCert()
) {
  execFileSync(
    'openssl',
    [
      'req',
      '-x509',
      '-newkey',
      'rsa:2048',
      '-nodes',
      '-days',
      '14',
      '-subj',
      '/CN=id.localhost',
      '-addext',
      'subjectAltName=' + sans,
      '-keyout',
      files[0],
      '-out',
      files[1],
    ],
    { stdio: 'ignore' },
  );
  writeFileSync(join(dir, 'sans'), sans);
}
function validCert() {
  try {
    execFileSync('openssl', ['x509', '-in', files[1], '-checkend', '3600', '-noout'], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}
const [key, cert] = files.map((f) => readFileSync(f, 'utf8'));
if (existsSync(socket) && lstatSync(socket).isSocket()) {
  const client = net.connect(socket);
  try {
    await once(client, 'connect');
    throw Error('Local account service already running');
  } catch (e) {
    if (e.code !== 'ECONNREFUSED') throw e;
    unlinkSync(socket);
  } finally {
    client.destroy();
  }
}
const services = [];
async function start(server, port) {
  if (typeof port === 'string') server.listen(port);
  else server.listen(port, '127.0.0.1');
  await once(server, 'listening');
  services.push(() => {
    server.closeAllConnections();
    return new Promise((resolve) => server.close(resolve));
  });
}
try {
  const { store, close } = await database(join(dir, 'd1'));
  services.push(close);
  const staff = creator(store, privateDir);
  const providers = await mockProviders(hub, login);
  await start(
    http.createServer(async (req, res) => {
      try {
        let text = '';
        for await (const b of req) {
          text += b;
          if (text.length > 4096) throw Error();
        }
        const args = JSON.parse(text);
        const value = await store.exclusive(() => staff.operate(args));
        res.end(JSON.stringify(value));
      } catch {
        res.writeHead(403);
        res.end('{"error":"请检查审核对象、当前状态和依据"}');
      }
    }),
    socket,
  );
  chmodSync(socket, 0o600);
  await store.cleanup();
  const timer = setInterval(
    () => store.exclusive(() => store.cleanup()).catch(() => console.error('cleanup failed')),
    3600000,
  );
  services.push(() => clearInterval(timer));
  for (const g of games) {
    const verify = async (req) => {
      if (!enabled || req.method !== 'POST') return new Response(null, { status: 403 });
      try {
        const value = await req.text();
        const path = new URL(req.url).pathname;
        if (path === '/redeem')
          return new Response(await store.exclusive(() => store.redeem(g.scope, value)));
        if (path === '/resolve') return new Response(await store.resolve(g.scope, value));
      } catch {}
      return new Response(null, { status: 401 });
    };
    const worker = await serve({ ...g, root: join(dir, 'fixtures'), identity: { key, cert, hub, verify } });
    services.push(worker.close);
  }
  await start(https.createServer({ key, cert }, loginHandler(login, hub, providers)), 8791);
  const integrated = process.env.SHELF_SITE === '1';
  const handler = hubHandler({ hub, login, games, providers, store, creator: staff, enabled, integrated });
  await start(
    https.createServer({ key, cert }, integrated ? withCatalog(handler, hub, games) : handler),
    8790,
  );
  console.log('Ready', hub);
  await Promise.race(['SIGINT', 'SIGTERM'].map((s) => once(process, s)));
} finally {
  for (const stop of services.reverse()) await stop();
}
