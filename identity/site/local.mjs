import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.xml': 'application/xml',
  '.txt': 'text/plain',
};
export function withCatalog(handler, hub, games) {
  return async (req, res) => {
    const url = new URL(req.url, hub);
    if (url.origin !== hub || 'https://' + req.headers.host !== hub) return res.writeHead(403).end();
    if (url.pathname.startsWith('/v1/')) return handler(req, res);
    if (!['HEAD', 'GET'].includes(req.method)) return res.writeHead(405).end();
    let path = url.pathname;
    if (path.endsWith('/')) path += 'index.html';
    if (!/^\/[a-zA-Z0-9_/-]+\.[a-z]+$/.test(path) || !types[extname(path)]) return res.writeHead(404).end();
    try {
      const data = await readFile(new URL('../.local/site' + path, import.meta.url));
      res.writeHead(200, {
        'Content-Type': types[extname(path)],
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy':
          "script-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self' " +
          games.map((g) => g.origin).join(' '),
      });
      res.end(data);
    } catch {
      res.writeHead(404).end();
    }
  };
}
