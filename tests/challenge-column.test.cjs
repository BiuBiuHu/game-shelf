const assert = require("node:assert/strict");
const { readFileSync, existsSync } = require("node:fs");
const { test } = require("node:test");
const locales = ["","zh/","zh-hant/","es/","pt/","fr/","de/","ja/","ko/","ar/","hi/","id/","ru/","it/","tr/"];
const titles = new Set();
const route = "same-brief-challenges/";
const rounds = ["nightshift-model-comparison/","ai-tower-defense-comparison/","ai-racing-game-comparison/","rockfield-3d-model-comparison/"];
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
test("all four rounds are linked from the column and remain independently crawlable", () => {
  const base = "https://gameshelf.top/";
  const sitemap = readFileSync("_site/sitemap.xml","utf8");
  for (const lang of locales) {
    const page = read(lang+route);
    assert.ok(sitemap.includes(`<loc>${base}${lang}${route}</loc>`));
    assert.deepEqual(schema(page).mainEntity.itemListElement.map(x=>x.url), [rounds[3],...rounds.slice(0,3)].map(r=>base+lang+r));
    for (const round of rounds) {
      assert.ok(page.includes(`href="../${round}"`));
      assert.ok(sitemap.includes(`<loc>${base}${lang}${round}</loc>`));
      assert.match(read(lang+round), /href="\.\.\/same-brief-challenges\//);
    }
    const pictures = [...page.matchAll(/<img src="([^"]*previews\/[^"]+)"[^>]+>/g)];
    assert.equal(pictures.length,12);
    assert.ok(pictures.every(m=>existsSync("_site/"+m[1].replace(/^(?:\.\.\/)+/,""))));
    assert.doesNotMatch(page, /<iframe|<video/);
  }
});


test("all rounds show their builds and original play buttons without another navigation step", () => {
  const sections = ["rockfield-3d","nightshift", "tower-defense", "racing"];
  for (const lang of locales) {
    const page = read(lang+route);
    const cards = [...page.matchAll(/data-challenge-play="([^"]+)" href="([^"]+)" target="_blank" rel="noopener noreferrer"/g)];
    assert.equal(cards.length,12,lang);
    for (const [,slug,url] of cards) {
      assert.equal(url,JSON.parse(readFileSync(`games/${slug}.json`,"utf8")).url);
    }
    assert.deepEqual([...page.matchAll(/class="challenge-group" id="round-([^"]+)"/g)].map(x=>x[1]),sections,lang);
    for(const section of sections) {
      assert.ok(page.includes(`href="#round-${section}"`),lang);
      assert.ok(page.includes(`id="round-${section}"`),lang);
    }
    const touch = JSON.parse(readFileSync("games/uno-serra-do-sol.json","utf8")).mobile_url;
    assert.ok(page.includes(`href="${touch}" target="_blank"`));
    assert.doesNotMatch(page, /<details|role="tablist"/);
  }
});

test("the short-page footer sits at the viewport bottom in normal document flow", () => {
  const css = readFileSync("assets/style.css","utf8");
  assert.match(css,/body\{min-height:100vh;min-height:100dvh;display:flex;flex-direction:column\}/);
  assert.match(css,/body>footer\{margin-block-start:auto\}/);
  assert.doesNotMatch(css,/footer[^{}]*\{[^{}]*position:(?:fixed|sticky)/);
});

test("switching sections preserves the home header, locale selector and GitHub control", () => {
  const shared = page => page.match(/<header class="site-header"[^]*?<\/header>/)[0];
  for (const lang of locales) {
    const paths = ["","page/2/","games/frog-ferry/","models/","gpt-6-3-astra-games/",route,"nightshift-model-comparison/","rights/"];
    const base = "https://gameshelf.top/"+lang;
    const neutral = (header,path) => header.replace(/ aria-current="(?:page|location)"/g,"")
      .replace(/ (href|src)="([^"]+)"/g,(_,attr,value)=>` ${attr}="${new URL(value,base+path).href}"`);
    const homeHeader = neutral(shared(read(lang)),"");
    const browseLink = /<a href="([^"]+)"(?: aria-current="[^"]+")? data-i18n="browse">/;
    assert.equal(homeHeader.match(browseLink)[1], base, lang + " homepage");
    assert.match(read(lang), /class="deck-browse" href="#games"/);
    for (const path of paths) {
      const header = shared(read(lang+path));
      assert.equal(neutral(header,path),homeHeader,lang+path);
      if (path === route) assert.match(header,/aria-current="page" data-i18n="challenges"/);
      if (path === "models/") assert.match(header,/aria-current="page" data-i18n="models"/);
    }
  }
});

test("search titles identify playable AI game comparisons and challenge participants link to their own round", () => {
  const members = [
    [rounds[3], ["rockfield-3d-astra","rockfield-3d"]],
    [rounds[0], ["nightshift-fable","nightshift-gemini"]],
    [rounds[1], ["emberwatch","emberheart","emberhold","lanternward"]],
    [rounds[2], ["uno-serra-da-mata","uno-circuito-da-serra","uno-serra-do-lume","uno-serra-do-sol"]],
  ];
  for (const lang of locales) {
    const column = read(lang + route);
    assert.ok(column.includes("NIGHTSHIFT"),lang);
    for (const [round, slugs] of members) {
      for (const slug of slugs) {
        assert.ok(read(lang+"games/"+slug+"/").includes(`data-game-round href="../../${round}"`),lang+slug);
      }
    }
    assert.doesNotMatch(read(lang+"games/frog-ferry/"),/data-game-round/);
  }
  assert.match(read("zh/"+route),/<title>AI 游戏同题比赛：在线试玩与模型对比 \| Game Shelf<\/title>/);
  assert.match(read(route),/<title>Same-Brief AI Game Challenges: Play and Compare/);
});

test("both ROCKFIELD originals have distinct credited gameplay frames in round and detail pages", () => {
  const slugs = ["rockfield-3d-astra", "rockfield-3d"];
  for (const lang of locales) {
    for (const slug of slugs) {
      for (const page of [read(lang+rounds[3]), read(lang+route)]) {
        assert.ok(page.includes(`/previews/${slug}.webp"`), lang+slug);
      }
      const detail = read(lang+`games/${slug}/`);
      assert.ok(detail.includes(`/previews/detail/${slug}.webp"`), lang+slug);
      assert.ok(detail.includes(JSON.parse(readFileSync(`games/${slug}.json`, 'utf8')).preview_source));
    }
  }
  assert.notDeepEqual(readFileSync("_site/previews/rockfield-3d-astra.webp"),readFileSync("_site/previews/rockfield-3d.webp"));
});
