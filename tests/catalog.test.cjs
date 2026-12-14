const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

test("horizontal filters intersect, show empty state, reset, and restore query", () => {
  function button(value = "") {
    return {dataset:{value},addEventListener(_, fn) {this.click = fn;},
      setAttribute(name, value) {this[name] = value;}, focus() {this.focused = true;}};
  }
  const genre = ["","racing","puzzle","exploration"].map(button);
  const model = ["","gpt-6-3-astra","claude-opus-5-5","unknown"].map(button);
  const reset = button(), empty={}, count={};
  const groups = {'[data-facet="genre"] [data-value]':genre,'[data-facet="model"] [data-value]':model};
  const filters = {querySelector: key => key === "[data-reset]" ? reset : count, querySelectorAll:key=>groups[key]};
  const cards = [
    {dataset:{genre:"racing",models:"gpt-6-3-astra"}},
    {dataset:{genre:"racing",models:"claude-opus-5-5"}},
    {dataset:{genre:"exploration",models:"gpt-6-3-astra claude-opus-5-5"}},
    {dataset:{genre:"puzzle",models:"unknown"}}
  ];
  const document = {querySelector:key=>key==="[data-filters]"||key==="[data-summary]"?filters:empty,querySelectorAll:()=>cards};
  const window = {location:{href:"https://example.test/?model=gpt-6-3-astra&genre=racing&keep=1#games"},
    history:{replaceState(_, __, url){window.location.href=url.href;}},addEventListener(key, fn){this[key]=fn;}};
  vm.runInNewContext(fs.readFileSync("assets/catalog.js","utf8"),{document,window,URL});
  assert.deepEqual(cards.map(x=>x.hidden),[false,true,true,true]);
  assert.equal(genre[1]["aria-pressed"],"true");
  assert.equal(model[1]["aria-pressed"],"true");
  genre[2].click();
  assert.equal(count.textContent,"0");
  assert.equal(empty.hidden,false);
  assert.match(window.location.href,/genre=puzzle/);
  model[3].click();
  assert.deepEqual(cards.map(x=>x.hidden),[true,true,true,false]);
  reset.click();
  assert.equal(count.textContent,"4");
  assert.equal(window.location.href,"https://example.test/?keep=1#games");
  assert.equal(genre[0].focused,true);
  window.location.href="https://example.test/?model=claude-opus-5-5&genre=invalid";
  window.popstate();
  assert.equal(genre[0]["aria-pressed"],"true");
  assert.deepEqual(cards.map(x=>x.hidden),[true,false,false,true]);
});

test("built catalog cards and original game buttons leave the directory tab open", () => {
  const cards = fs.readFileSync("_site/index.html", "utf8");
  const entries = fs.readdirSync("games").filter(file => file.endsWith(".json"));
  const cardLinks = Array.from(cards.matchAll(/<a class="card-entry"[^>]+>/g), match => match[0]);
  assert.equal(cardLinks.length, entries.length);
  for (const link of cardLinks) {
    assert.match(link, /href="games\/[^"]+\//);
    assert.match(link, /target="_blank" rel="noopener"/);
  }
  for (const file of entries) {
    const slug = file.slice(0, -5);
    const detail = fs.readFileSync(`_site/games/${slug}/index.html`, "utf8");
    assert.match(detail, /<a class="btn primary" href="https:\/\/[^"]+" target="_blank" rel="external noopener noreferrer">/);
    assert.match(detail, /<a class="nav back" href="\.\.\/\.\.\/"/);
  }
});

test("filter rows wrap their buttons instead of creating horizontal scrollbars", () => {
  const css = fs.readFileSync("assets/style.css", "utf8");
  const groups = Array.from(css.matchAll(/\.filter-scroll\s*\{([^}]+)\}/g), m => m[1]);
  assert.ok(groups.some(rule => /flex-wrap\s*:\s*wrap/.test(rule)));
  assert.ok(groups.every(rule => !/overflow(?:-x)?\s*:\s*(?:auto|scroll)/.test(rule)));
  assert.match(css, /\.filter-tab\{[^}]*max-inline-size:100%[^}]*overflow-wrap:anywhere/);
});

test("sitemap, robots and structured data use the production host", () => {
  const base = "https://gameshelf.top/";
  const html = fs.readFileSync("_site/index.html", "utf8");
  assert.ok(html.includes(`rel="canonical" href="${base}"`));
  const data = JSON.parse(html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1]);
  const map = fs.readFileSync("_site/sitemap.xml", "utf8");
  const urls = Array.from(map.matchAll(/<loc>([^<]+)<\/loc>/g), m => m[1]);
  assert.ok(urls.length >= 15 * (2 + data.mainEntity.itemListElement.length));
  assert.equal(new Set(urls).size,urls.length);
  assert.ok(urls.every(url => url.startsWith(base)));
  for (const item of data.mainEntity.itemListElement) {
    assert.ok(urls.includes(item.url));
    const detail = fs.readFileSync("_site/" + item.url.slice(base.length) + "index.html", "utf8");
    const game = JSON.parse(detail.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1]);
    assert.equal(game.url, item.url);
    assert.equal(game.mainEntity["@type"], "VideoGame");
  }
  assert.ok(fs.readFileSync("_site/robots.txt", "utf8").includes(`Sitemap: ${base}sitemap.xml`));
});

test("GPT-6.3 collection is crawlable in English and Simplified Chinese", () => {
  const routes = ["gpt-6-3-astra-games/", "zh/gpt-6-3-astra-games/"];
  const sitemap = fs.readFileSync("_site/sitemap.xml", "utf8");
  const modelGames = fs.readdirSync("games").filter(s => s.endsWith(".json"))
    .map(s => JSON.parse(fs.readFileSync("games/" + s, "utf8")))
    .filter(g => g.models?.includes("gpt-6-3-astra"));
  assert.ok(modelGames.length >= 5);
  for (const route of routes) {
    const html = fs.readFileSync("_site/" + route + "index.html", "utf8");
    const url = "https://gameshelf.top/" + route;
    assert.ok(html.includes(`rel="canonical" href="${url}"`));
    assert.ok(sitemap.includes(`<loc>${url}</loc>`));
    assert.match(html, /hreflang="en"/);
    assert.match(html, /hreflang="zh-Hans"/);
    for (const game of modelGames) {
      assert.ok(html.includes(`href="${game.url}" target="_blank"`));
      assert.ok(html.includes(game.evidence_url));
      assert.ok(html.includes(`games/${game.slug}/`));
    }
  }
});

test("every sitemap page serves a canonical URL and reciprocal alternates across all 15 languages", () => {
  const base = "https://gameshelf.top/";
  const locations = Array.from(fs.readFileSync("_site/sitemap.xml","utf8").matchAll(/<loc>([^<]+)<\/loc>/g), m => m[1]);
  const seen = new Set(locations);
  for (const url of locations) {
    const html = fs.readFileSync("_site/" + url.slice(base.length) + "index.html", "utf8");
    assert.ok(html.includes(`rel="canonical" href="${url}"`), url);
    const alt = Array.from(html.matchAll(/hreflang="([^"]+)" href="([^"]+)"/g), m => [m[1],m[2]]);
    assert.equal(alt.length,16,url);
    assert.ok(alt.every(([,href]) => seen.has(href)),url);
    const lang = html.match(/<html lang="([^"]+)"/)[1];
    const rtl = lang === "ar" ? "rtl" : "ltr";
    assert.ok(html.includes(`dir="${rtl}"`));
    assert.ok(alt.some(([k,href]) => k===lang&&href===url),"self alternate "+url);
    assert.ok(!/\{\{[A-Z]+\}\}/.test(html),url);
    const style = html.match(/href="([^"]*style\.css\?v=[^"]+)"/)[1];
    const asset = new URL(style,url).pathname;
    assert.ok(fs.existsSync("_site"+asset),"shared stylesheet "+url);
  }
  const game = fs.readFileSync("_site/ar/games/lanternward/index.html","utf8");
  assert.match(game,/ابنِ بلدة/);
  assert.match(game,/\.\.\/\.\.\/gemini-4-carbon-games\//);
  const discover=fs.readFileSync("_site/ja/gemini-4-games/index.html","utf8");
  assert.match(discover,/Gemini 4 Hydrogen/);
  assert.match(discover,/Gemini 4 Neon/);
  assert.match(discover,/Gemini 4 Carbon/);
  assert.match(discover,/ゲーム/);
});

test("racing comparison includes four original variants and the distinct touch build", () => {
  const urls = ["fable/","opus/","astra/","astra-6-3/"].map(path => "https://viktorkav.com.br/apoio/uno-com-escada/" + path);
  for (const prefix of ["","zh/","pt/","ar/"]) {
    const html = fs.readFileSync("_site/"+prefix+"ai-racing-game-comparison/index.html","utf8");
    assert.equal((html.match(/class="topic-card"/g)||[]).length,4);
    for (const url of urls) assert.ok(html.includes(`href="${url}" target="_blank"`),url);
    assert.ok(html.includes('astra-6-3/mobile/?v=2" target="_blank"'));
    assert.ok(html.includes("GPT-6.2 Astra"));
  }
  const detail = fs.readFileSync("_site/zh/games/uno-serra-do-sol/index.html","utf8");
  assert.ok(detail.includes("astra-6-3/mobile/?v=2"));
  assert.match(detail,/需要支持 WebGPU/);
});
