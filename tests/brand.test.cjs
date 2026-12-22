const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('all published HTML routes share the brand image, one unambiguous favicon', () => {
  const folder = path.resolve('_site');
  const svg = fs.readFileSync(path.join(folder, 'game-shelf-mark.svg'), 'utf8');
  const ico = fs.readFileSync(path.join(folder, 'favicon.ico'));
  const png = fs.readFileSync(path.join(folder, 'favicon-96.png'));
  assert.deepEqual([...png.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
  assert.equal(png.readUInt32BE(16), 96);
  assert.equal(png.readUInt32BE(20), 96);
  assert.match(svg, /viewBox="0 0 32 32"/);
  assert.deepEqual([...ico.subarray(0, 4)], [0, 0, 1, 0]);
  const icoWidths = Array.from({length: ico.readUInt16LE(4)}, (_, i) => ico[6 + 16 * i]);
  assert.deepEqual(icoWidths, [16, 32, 48, 96]);
  const paths = [...fs.readFileSync(path.join(folder, 'sitemap.xml'), 'utf8').matchAll(/<loc>(.*?)<\/loc>/g)];
  assert.ok(paths.length > 0);
  for (const [, url] of paths) {
    const file = path.join(folder, new URL(url).pathname, 'index.html');
    const html = fs.readFileSync(file, 'utf8');
    const mark = html.match(/class="brand-mark" src="([^"]+)" width="28" height="28" alt="">/);
    const icons = [...html.matchAll(/<link rel="icon" href="([^"]+)"/g)];
    assert.ok(mark, url);
    assert.equal(icons.length, 1, url);
    assert.equal(icons[0][1], '/favicon.ico', url);
    assert.match(html, /href="\/favicon\.ico" type="image\/x-icon"/);
    const [ref, version] = mark[1].split('?v=');
    assert.match(version, /^[0-9a-f]{10}$/);
    assert.equal(path.resolve(path.dirname(file), ref), path.join(folder, 'game-shelf-mark.svg'), url);
  }
});
