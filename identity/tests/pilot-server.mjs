// Loopback only. No request from Chromium is ever forwarded to a live OAuth provider.
// Validate the outgoing authorization URL then emulate consent and callback locally.
import { createServer } from 'node:https';
import { readFileSync } from 'node:fs';
import { pilot, origin } from './pilot.mjs';
const lab = await pilot();
const dir = process.argv[2];
const server = createServer(
  { cert: readFileSync(dir + '/cert.pem'), key: readFileSync(dir + '/key.pem') },
  async (req, res) => {
    try {
      const local = 'https://127.0.0.1:' + server.address().port;
      if ('https://' + req.headers.host !== local) throw Error();
      const chunks = [];
      for await (const c of req) chunks.push(c);
      const form =
        req.method === 'POST'
          ? Object.fromEntries(new URLSearchParams(Buffer.concat(chunks).toString()))
          : undefined;
      const reply = await lab.fetch(
        req.url,
        req.headers.cookie || '',
        form,
        undefined,
        req.headers.origin === local ? origin : 'invalid',
      );
      const headers = Object.fromEntries(reply.headers);
      if (headers.location?.startsWith('https://')) {
        headers.location = lab
          .grant(headers.location, req.headers.cookie?.includes('simulate=cancel') ? 'cancel' : 'ok')
          .slice(origin.length);
      }
      delete headers['content-length'];
      res.writeHead(reply.status, headers);
      res.end(await reply.text());
    } catch {
      res.writeHead(500);
      res.end();
    }
  },
);
server.listen(0, '127.0.0.1', () => console.log('https://127.0.0.1:' + server.address().port + '/'));
process.on('SIGTERM', async () => {
  server.close();
  await lab.close();
  process.exit(0);
});
