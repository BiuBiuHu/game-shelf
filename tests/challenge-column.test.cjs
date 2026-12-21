const assert = require("node:assert/strict");
const { readFileSync, existsSync } = require("node:fs");
const { test } = require("node:test");
const locales = ["","zh/","zh-hant/","es/","pt/","fr/","de/","ja/","ko/","ar/","hi/","id/","ru/","it/","tr/"];
const titles = new Set();
const route = "same-brief-challenges/";
const rounds = ["ai-tower-defense-comparison/","ai-racing-game-comparison/","nightshift-model-comparison/"];
const read = path => readFileSync(`_site/${path}index.html`, "utf8");
const schema = body => JSON.parse(body.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1]);
test("the header and model index link to a localized challenge column, not a temporary model", () => {
  const root = "https://gameshelf.top/";
  for (const lang of locales) {
    const home = read(lang), column = read(lang+route);
    const nav = home.match(/<nav class="header-nav"[^]*?<\/nav>/)[0];
    assert.match(nav, /href="\.\/same-brief-challenges\/" data-i18n="challenges">[^<]+<\/a>/);
    assert.doesNotMatch(nav, /href="[^"]*gpt-6-3-astra-games/);
    assert.match(read(lang+"games/frog-ferry/"), /href="\.\.\/\.\.\/same-brief-challenges\/" data-i18n="challenges"/);
    assert.match(read(lang+"models/"), /href="\.\.\/same-brief-challenges\//);
    assert.match(read(lang+"models/"), /href="\.\.\/gpt-6-3-astra-games\//);
    assert.match(column, /href="\.\.\/same-brief-challenges\/" aria-current="page"/);
    assert.ok(column.includes(`rel="canonical" href="${root}${lang}${route}"`));
    titles.add(schema(column).name);
  }
  assert.equal(titles.size,15);
});
test("all three original rounds are linked from the column and remain independently crawlable", () => {
  const base = "https://gameshelf.top/";
  const sitemap = readFileSync("_site/sitemap.xml","utf8");
  for (const lang of locales) {
    const page = read(lang+route);
    assert.ok(sitemap.includes(`<loc>${base}${lang}${route}</loc>`));
    assert.deepEqual(schema(page).mainEntity.itemListElement.map(x=>x.url), rounds.map(r=>base+lang+r));
    for (const round of rounds) {
      assert.ok(page.includes(`href="../${round}"`));
      assert.ok(sitemap.includes(`<loc>${base}${lang}${round}</loc>`));
      assert.match(read(lang+round), /href="\.\.\/same-brief-challenges\//);
    }
    const pictures = [...page.matchAll(/<img src="([^"]*previews\/[^"]+)"[^>]+>/g)];
    assert.equal(pictures.length,3);
    assert.ok(pictures.every(m=>existsSync("_site/"+m[1].replace(/^(?:\.\.\/)+/,""))));
    assert.doesNotMatch(page, /<iframe|<video/);
  }
});
