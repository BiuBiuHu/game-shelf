const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const brand = 'https://gameshelf.top/social/chat/game-shelf-logo.jpg';
const images = head => [...head.matchAll(/property="og:image" content="([^"]+)"/g)].map(([,url]) => url);

test('all 15 homepages serve localized social metadata and same-origin JPEG previews', () => {
  const locales = ['', 'zh/', 'zh-hant/', 'es/', 'pt/', 'fr/', 'de/', 'ja/', 'ko/', 'ar/', 'hi/', 'id/', 'ru/', 'it/', 'tr/'];
  const titles = new Set();
  for (const prefix of locales) {
    const html = fs.readFileSync('_site/' + prefix + 'index.html', 'utf8');
    const head = html.split('</head>')[0];
    const asset = prefix === 'zh/' ? 'home-card-zh.jpg' : 'home-card.jpg';
    const url = 'https://gameshelf.top/social/' + asset;
    assert.ok(head.includes(`property="og:image" content="${url.replace("/social/", "/social/chat/")}"`), prefix);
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

test('detail, topic, comparison, pagination and rights pages have unique-context social cards', () => {
  const cases = [
    ['zh/games/tire-money/', 'social/games/tire-money.jpg', /TIRE MONEY|轮胎/],
    ['games/rockfield-3d/', 'social/games/rockfield-3d.jpg', /ROCKFIELD 3D/],
    ['games/rockfield-3d-astra/', 'social/games/rockfield-3d-astra.jpg', /ROCKFIELD 3D/],
    ['zh/rockfield-3d-model-comparison/', 'social/games/rockfield-3d-astra.jpg', /岩群突围 3D/],
    ['fr/claude-opus-5-6-games/', 'social/games/tire-money.jpg', /Claude Opus 5.6/],
    ['zh/ai-tower-defense-comparison/', 'social/games/emberwatch.jpg', /同一提示词/],
    ['es/page/2/', 'social/', /2/],
    ['ar/rights/', 'social/directory-card.jpg', /Game Shelf/],
  ];
  for (const [route, image, headline] of cases) {
    const head = fs.readFileSync('_site/' + route + 'index.html', 'utf8').split('</head>')[0];
    assert.equal(images(head).length, 2, route);
    assert.match(head.match(/property="og:title" content="([^"]+)"/)?.[1] || '', headline, route);
    assert.ok(head.includes(`property="og:url" content="https://gameshelf.top/${route}"`), route);
    const [logo, url] = images(head);
    assert.equal(logo, brand, route);
    assert.ok(url?.startsWith('https://gameshelf.top/' + image.replace("social/", "social/chat/")), route);
    const wide = head.match(/name="twitter:image" content="([^"]+)"/)?.[1];
    assert.equal(new URL(wide).pathname, new URL(url).pathname.replace('/social/chat/', '/social/'), route);
    assert.match(head, /property="og:image:width" content="600"/);
    assert.match(head, /property="og:image:height" content="600"/);
    assert.ok(head.includes(`rel="image_src" href="${brand}"`), route);
    assert.ok(head.includes('href="https://gameshelf.top/social/share-icon.png"'), route);
    const asset = fs.readFileSync('_site' + new URL(url).pathname);
    assert.equal(asset.readUInt16BE(0), 0xffd8, route);
    assert.ok(asset.length < 100_000, route);
    assert.doesNotMatch(head, /\{\{SOCIAL\}\}/, route);
  }
});

test('all public routes announce the logo first and page art second, without fetching either in the body', () => {
  const routes = [...fs.readFileSync('_site/sitemap.xml', 'utf8').matchAll(/<loc>https:\/\/gameshelf\.top\/(.*?)<\/loc>/g)];
  assert.ok(routes.length > 1000);
  const logoBytes = fs.readFileSync("_site" + new URL(brand).pathname);
  assert.equal(logoBytes.readUInt16BE(0), 0xffd8);
  assert.ok(logoBytes.length < 50_000);
  for (const [,route] of routes) {
    const [head, body] = fs.readFileSync('_site/' + route + 'index.html', 'utf8').split('</head>');
    const [logo, compact] = images(head);
    assert.equal(logo, brand, route);
    assert.ok(compact?.startsWith('https://gameshelf.top/social/chat/'), route);
    assert.equal(new URL(compact).search, '', route);
    assert.ok(fs.statSync('_site' + new URL(compact).pathname).size < 100_000, route);
    assert.equal(images(head).length, 2, route);
    assert.doesNotMatch(body, /(?:src|srcset)="[^"]*\/social\//, route);
  }
});

test('game card leads with model and gameplay while attribution stays on the page', () => {
  for (const locale of ['', 'zh/', 'zh-hant/', 'es/', 'pt/', 'fr/', 'de/', 'ja/', 'ko/', 'ar/', 'hi/', 'id/', 'ru/', 'it/', 'tr/']) {
    const html = fs.readFileSync('_site/' + locale + 'games/tire-money/index.html', 'utf8');
    const [head, body] = html.split('</head>');
    const desc = head.match(/property="og:description" content="([^"]+)"/)?.[1];
    assert.ok(desc?.includes('Claude Opus 5.6'), locale);
    assert.doesNotMatch(desc, /Danteboiz420/);
    assert.ok(head.includes(`name="twitter:description" content="${desc}"`), locale);
    assert.match(body, /Danteboiz420/);
    assert.match(head, /rel="icon" href="\/favicon\.ico" type="image\/x-icon"/);
    assert.equal(head.match(/property="og:description"/g)?.length, 1);
  }
  const zh = fs.readFileSync('_site/zh/games/tire-money/index.html','utf8');
  assert.match(zh, /property="og:description" content="Claude Opus 5\.6 制作的赛车漂移游戏/);
  assert.match(zh, /name="description" content="Danteboiz420 用 Claude Opus 5\.6/);
});
