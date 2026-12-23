// Local-only adapter. The serving runtime never gets a path to the private store.
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { once } from 'node:events';

const here = fileURLToPath(new URL('.', import.meta.url));

export function gameOrigin(game, version, port, secure) {
  return (secure ? 'https://' : 'http://') + game + '.' + version.slice(0, 24) + '.localhost:' + port;
}

export async function serve({ root, game, version, online = false, port = 8787, identity }) {
  const tmp = mkdtempSync(join(tmpdir(), 'shelf-runtime-'));
  let mf;
  async function close() {
    try {
      await mf?.dispose();
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  }
  try {
    const directory = join(tmp, 'public');
    const headers = JSON.parse(
      execFileSync('python3', [join(here, '../hosting/snapshot.py'), root, game, version, directory], {
        encoding: 'utf8',
      }),
    );
    const origin = gameOrigin(game, version, port, !!identity);
    mf = new Miniflare(
      convertV4MiniflareOptions({
        host: '127.0.0.1',
        port,
        cf: false,
        modules: true,
        modulesRoot: here,
        scriptPath: join(here, 'worker.mjs'),
        compatibilityDate: '2026-12-14',
        assets: {
          directory,
          binding: 'ASSETS',
          run_worker_first: true,
          routerConfig: { has_user_worker: true },
        },
        ...(identity
          ? {
              https: true,
              httpsKey: identity.key,
              httpsCert: identity.cert,
              serviceBindings: { IDENTITY: identity.verify },
            }
          : {}),
        bindings: {
          ...(identity ? { HUB: identity.hub } : {}),
          ORIGIN: origin,
          GAME: game,
          VERSION: version,
          ONLINE: online,
          HEADERS: headers,
        },
        durableObjects: { LOBBY: { className: 'Lobby', useSQLite: true } },
      }),
    );
    await mf.ready;
    return { origin, close };
  } catch (error) {
    await close();
    throw error;
  }
}

async function main([cmd, root, game, version, option]) {
  const servers = [];
  let fixtures;
  try {
    if (cmd === 'demo') {
      fixtures = mkdtempSync(join(tmpdir(), 'shelf-demo-'));
      const games = JSON.parse(execFileSync('python3', [join(here, 'fixtures.py'), fixtures]));
      for (const entry of games) servers.push(await serve({ root: fixtures, ...entry }));
    } else if (cmd === 'serve' && root && game && version && (!option || option === '--online')) {
      servers.push(await serve({ root: resolve(root), game, version, online: option === '--online' }));
    } else {
      throw new Error('Use demo or serve ROOT GAME APPROVED_HASH [--online]');
    }
    for (const { origin } of servers) console.log(origin);
    await Promise.race(['SIGINT', 'SIGTERM'].map((signal) => once(process, signal)));
  } finally {
    await Promise.all(servers.map((s) => s.close()));
    if (fixtures) rmSync(fixtures, { recursive: true, force: true });
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main(process.argv.slice(2));
}
