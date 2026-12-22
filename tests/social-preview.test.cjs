const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

test('all 15 homepages serve localized social metadata and same-origin JPEG previews', () => {
  const locales = ['', 'zh/', 'zh-hant/', 'es/', 'pt/', 'fr/', 'de/', 'ja/', 'ko/', 'ar/', 'hi/', 'id/', 'ru/', 'it/', 'tr/'];
  const titles = new Set();
  for (const prefix of locales) {
    const html = fs.readFileSync('_site/' + prefix + 'index.html', 'utf8');
    const head = html.split('</head>')[0];
    const asset = prefix === 'zh/' ? 'home-card-zh.jpg' : 'home-card.jpg';
    const url = 'https://gameshelf.top/social/' + asset;
    assert.ok(head.includes(`property="og:image" content="${url}"`), prefix);
    assert.ok(head.includes(`name="twitter:image" content="${url}"`), prefix);
    assert.ok(head.includes('name="twitter:card" content="summary_large_image"'), prefix);
    assert.ok(head.includes(`property="og:url" content="https://gameshelf.top/${prefix}"`), prefix);
    const title = head.match(/property="og:title" content="([^"]+)"/)?.[1];
    assert.ok(title?.includes('Game Shelf'), prefix);
    titles.add(title);
    assert.doesNotMatch(html.split('</head>')[1], /social\/home-card/);
    assert.ok(fs.statSync('_site/social/' + asset).size < 120_000);
  }
  assert.equal(titles.size, 15);
  const zh = fs.readFileSync('_site/zh/index.html', 'utf8');
  assert.match(zh, /AI 游戏，点开就能玩/);
  assert.match(zh, /打开浏览器直接试玩，不用下载/);
});
