import { Miniflare, convertV4MiniflareOptions } from 'miniflare';
import { readFileSync } from 'node:fs';
import { Store } from './store.mjs';
export async function database(dir, clock) {
  const mf = new Miniflare(
    convertV4MiniflareOptions({
      host: '127.0.0.1',
      cf: false,
      modules: true,
      compatibilityDate: '2026-12-14',
      script: 'export default { fetch(){return new Response(null,{status:404})} }',
      d1Databases: ['DB'],
      resourcePersistencePath: dir || undefined,
    }),
  );
  try {
    const db = await mf.getD1Database('DB');
    await db.exec(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'));
    return { store: new Store(db, clock), close: () => mf.dispose() };
  } catch (e) {
    await mf.dispose();
    throw e;
  }
}
