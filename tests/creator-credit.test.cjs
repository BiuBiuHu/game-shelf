const assert = require('node:assert/strict');
const { readFileSync, existsSync } = require('node:fs');
const { test } = require('node:test');

const gallery = ['sunwind', 'slopwater', 'frog-ferry', 'storm-run', 'orrow'];
const captured = new Set(['storm-run', 'slopwater', 'sunwind', 'frog-ferry']);
const authorShots = new Set(['orrow', 'lightkeeper', 'torched']);
const email = 'biubiu_skyline@163.com';
const sitemap = readFileSync('_site/sitemap.xml', 'utf8');

test('curated links credit the makers without embedding or redistributing the games', () => {
  for (const slug of gallery) {
    const game = JSON.parse(readFileSync(`games/${slug}.json`, 'utf8'));
    assert.ok(game.creator && game.evidence_url && game.models.length);
    assert.ok(!game.devices?.includes('mobile'));
    if (captured.has(slug)) assert.equal(game.preview_source, game.url);
    else if (!authorShots.has(slug)) assert.equal(game.preview_source, undefined);
    assert.equal(existsSync(`_site/previews/${slug}.webp`), captured.has(slug) || authorShots.has(slug));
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

test('new gameplay screenshots keep first-party source credit and separate lightweight catalog and detail assets', () => {
  for (const [slug, host] of [['orrow', 'spawnfile.io'],['lightkeeper', 'img.itch.zone'],['torched', 'img.itch.zone']]) {
    const game = JSON.parse(readFileSync(`games/${slug}.json`, 'utf8'));
    assert.equal(new URL(game.preview_source).hostname,host);
    const page = readFileSync(`_site/zh/games/${slug}/index.html`, 'utf8');
    assert.ok(page.includes(`href="${game.preview_source}"`));
    assert.ok(page.includes(`previews/detail/${slug}.webp`));
    assert.ok(readFileSync(`_site/previews/${slug}.webp`).length < 50000);
  }
});

test('Snowball Panda preserves creator evidence and actual screenshot across locales', () => {
  const slug='snowball-panda';
  const game=JSON.parse(readFileSync(`games/${slug}.json`,'utf8'));
  assert.equal(game.models[0], 'claude-opus-5-6');
  assert.equal(game.preview_source,game.url);
  assert.match(game.description,/538 points/);
  assert.match(game.description,/no real-phone test/);
  assert.ok(game.description.includes('Haiku and Sonnet subagents'));
  const routes=[...sitemap.matchAll(new RegExp(`<loc>https://gameshelf.top/([^<]*?games/${slug}/)</loc>`,'g'))].map(match=>match[1]);
  assert.equal(routes.length,15);
  for(const route of routes) {
    const page=readFileSync(`_site/${route}index.html`,'utf8');
    assert.ok(page.includes(game.url) && page.includes(game.evidence_url) && page.includes(game.creator), route);
    assert.ok(page.includes(`previews/detail/${slug}.webp`), route);
    assert.equal([...page.matchAll(/hreflang=/g)].length,16);
  }
});
