const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('all published HTML routes share the brand image, stable search favicon and versioned tab icons', () => {
  const folder = path.resolve('_site');
  const svg = fs.readFileSync(path.join(folder, 'game-shelf-mark.svg'), 'utf8');
  const ico = fs.readFileSync(path.join(folder, 'favicon.ico'));
  const png = fs.readFileSync(path.join(folder, 'favicon-96.png'));
  assert.deepEqual([...png.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
  assert.equal(png.readUInt32BE(16), 96);
  assert.equal(png.readUInt32BE(20), 96);
  assert.match(svg, /viewBox="0 0 32 32"/);
  assert.deepEqual([...ico.subarray(0, 4)], [0, 0, 1, 0]);
  const paths = [...fs.readFileSync(path.join(folder, 'sitemap.xml'), 'utf8').matchAll(/<loc>(.*?)<\/loc>/g)];
  assert.ok(paths.length > 0);
  for (const [, url] of paths) {
    const file = path.join(folder, new URL(url).pathname, 'index.html');
    const html = fs.readFileSync(file, 'utf8');
    const mark = html.match(/class="brand-mark" src="([^"]+)" width="28" height="28" alt="">/);
    const icons = [...html.matchAll(/<link rel="icon" href="([^"]+)"/g)];
    assert.ok(mark, url);
    assert.equal(icons.length, 3, url);
    assert.doesNotMatch(icons[0][1], /[?#]/, url);
    assert.equal(path.resolve(path.dirname(file), icons[0][1]), path.join(folder, 'favicon-96.png'), url);
    assert.equal(icons[2][1], mark[1], url);
    for (const [index, name] of ['favicon.ico', 'game-shelf-mark.svg'].entries()) {
      const [ref, version] = icons[index+1][1].split('?v=');
      assert.match(version, /^[0-9a-f]{10}$/);
      assert.equal(path.resolve(path.dirname(file), ref), path.join(folder, name), url);
    }
  }
});
