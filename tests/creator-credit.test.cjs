const assert = require('node:assert/strict');
const { readFileSync, existsSync } = require('node:fs');
const { test } = require('node:test');

const gallery = ['sunwind', 'slopwater', 'frog-ferry', 'storm-run', 'orrow'];
const captured = new Set(['storm-run', 'slopwater', 'sunwind']);
const email = 'biubiu_skyline@163.com';
const sitemap = readFileSync('_site/sitemap.xml', 'utf8');

test('curated links credit the makers without embedding or redistributing the games', () => {
  for (const slug of gallery) {
    const game = JSON.parse(readFileSync(`games/${slug}.json`, 'utf8'));
    assert.ok(game.creator && game.evidence_url && game.models.length);
    assert.ok(!game.devices?.includes('mobile'));
    assert.equal(game.preview_source, captured.has(slug) ? game.url : undefined);
    assert.equal(existsSync(`_site/previews/${slug}.webp`), captured.has(slug));
    const page = readFileSync(`_site/zh/games/${slug}/index.html`, 'utf8');
    assert.ok(page.includes(`href="${game.evidence_url}"`));
    assert.ok(page.includes(`href="${game.url}"`));
    assert.ok(page.includes(game.creator));
    assert.doesNotMatch(page, /<iframe[\s>]/i);
    assert.equal([...sitemap.matchAll(new RegExp(`/games/${slug}/</loc>`, 'g'))].length, 15);
  }
});

test('every localized public page offers direct email contact', () => {
  const routes = [...sitemap.matchAll(/<loc>https:\/\/gameshelf\.top\/(.*?)<\/loc>/g)].map(match => match[1]);
  for (const route of routes) {
    const html = readFileSync(`_site/${route}index.html`, 'utf8');
    assert.equal(html.split(`href="mailto:${email}"`).length - 1, 1, route);
  }
  const rights = readFileSync('_site/zh/rights/index.html', 'utf8');
  assert.ok(rights.includes('联系我们'));
  assert.ok(rights.includes('template=rights.yml'));
});
