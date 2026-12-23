import http from 'node:http';
import { resolve } from 'node:path';
const socketPath = resolve(process.env.SHELF_STATE || '.local', 'operator.sock');
const req = http.request({ socketPath, method: 'POST', path: '/' }, (res) => {
  let text = '';
  res.on('data', (b) => (text += b));
  res.on('end', () => {
    console.log(JSON.stringify(JSON.parse(text), null, 2));
    if (res.statusCode !== 200) process.exitCode = 1;
  });
});
req.on('error', () => {
  console.error('请先启动本地身份服务');
  process.exitCode = 1;
});
req.end(JSON.stringify(process.argv.slice(2)));
