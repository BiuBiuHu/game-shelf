const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { mkdtempSync, readFileSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { test } = require('node:test');

test('Cloudflare analytics appears once per production document, never in local/PR builds', t => {
  const path = mkdtempSync(join(tmpdir(), 'game-shelf-analytics-'));
  t.after(() => rmSync(path, { recursive: true, force: true }));
  const preview = join(path, 'preview');
  const production = join(path, 'production');
  const build = (...args) => spawnSync('python3', ['build.py', ...args], { encoding: 'utf8' });

  for (const [output, flags] of [[preview, []], [production, ['--web-analytics']]]) {
    const result = build('--out', output, ...flags);
    assert.equal(result.status, 0, result.stderr);
  }
  const unsafe = build('--out', production, '--base-url', 'https://example.com/', '--web-analytics');
  assert.notEqual(unsafe.status, 0);
  assert.match(unsafe.stderr, /requires the production base URL/);

  const sitemap = readFileSync(join(production, 'sitemap.xml'), 'utf8');
  const routes = [...sitemap.matchAll(/<loc>https:\/\/gameshelf\.top\/(.*?)<\/loc>/g)].map(match => match[1]);
  assert.ok(routes.includes(''));
  assert.ok(routes.includes('zh/ai-racing-game-comparison/'));
  assert.ok(routes.length > 100);
  for (const route of routes) {
    const markup = readFileSync(join(production, route, 'index.html'), 'utf8');
    const snippets = [...markup.matchAll(/<script type="module" src="https:\/\/static\.cloudflareinsights\.com\/beacon\.min\.js" data-cf-beacon='([^']+)'/g)];
    assert.equal(snippets.length, 1, route);
    const options = JSON.parse(snippets[0][1]);
    assert.match(options.token, /^[a-f0-9]{32}$/);
    assert.equal(options.spa, false);
    assert.doesNotMatch(readFileSync(join(preview, route, 'index.html'), 'utf8'), /cloudflareinsights\.com|data-cf-beacon/);
  }
});
