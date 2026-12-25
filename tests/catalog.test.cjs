const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

test("sidebar intersects filters and search, supports composition, reset and shared URLs", () => {
  function button(value = "") {
    return {dataset:{value},addEventListener(key, fn) {this[key] = fn;},
      setAttribute(name, value) {this[name] = value;}, focus() {this.focused = true;}};
  }
  const genre = ["","racing","puzzle","exploration"].map(button);
  const model = ["","gpt-6-3-astra","claude-opus-5-5","unknown"].map(button);
  model[1].dataset.modelProvider="OpenAI";
  model[2].dataset.modelProvider="Anthropic";
  const order = ["latest", "provider"].map(value => {
    const el = button();
    el.dataset.order = value;
    return el;
  });
  const orderControl = {querySelectorAll:()=>order};
  const modelGroup = {children:model, replaceChildren(...children){this.children=children;}};
  const device = ["","pc","mobile"].map(button);
  const reset = button(), empty={}, count={}, badge={}, recent={};
  const search=button();
  const toggle=button();
  toggle["aria-expanded"]="false";
  toggle.disabled=true;
  toggle.getAttribute=function(name){return this[name];};
  toggle.getClientRects=()=>[{}];
  const groups = {'[data-facet="genre"] [data-value]':genre,'[data-facet="model"] [data-value]':model,'[data-facet="device"] [data-value]':device};
  const filters = {querySelectorAll:key=>groups[key],querySelector:()=>modelGroup};
  const cards = [
    {textContent:"Métro Paris", dataset:{gameCard:"metro-paris",creator:"Thomas Ricouard",genre:"racing",models:"gpt-6-3-astra",devices:"pc mobile"}},
    {textContent:"Red Racer", dataset:{gameCard:"red-racer",creator:"Lee",genre:"racing",models:"claude-opus-5-5",devices:"pc"}},
    {textContent:"Wild Forest", dataset:{gameCard:"wild-forest",creator:"Smith",genre:"exploration",models:"gpt-6-3-astra claude-opus-5-5",devices:"pc"}},
    {textContent:"Number Grid", dataset:{gameCard:"number-grid",creator:"Jo",genre:"puzzle",models:"unknown",devices:"mobile"}}
  ];
  const nodes = {filters,"model-order":orderControl,summary:{querySelector:k=>k==="[data-reset]"?reset:count},empty,search,"panel-toggle":toggle,
    "active-count":badge,"catalog-recent":recent};
  const document = {querySelector:key=>nodes[key.slice(6,-1)],querySelectorAll:()=>cards,createElement:()=>({})};
  const window = {location:{href:"https://example.test/?model=gpt-6-3-astra&genre=racing&device=mobile&q=metro&keep=1#games"},
    history:{replaceState(_, __, url){window.location.href=url.href;}},addEventListener(key, fn){this[key]=fn;}};
  vm.runInNewContext(fs.readFileSync("assets/catalog.js","utf8"),{document,window,URL});
  assert.deepEqual(cards.map(x=>x.hidden),[false,true,true,true]);
  assert.equal(badge.textContent,"3");
  assert.equal(toggle.disabled,false);
  assert.equal(toggle.getAttribute("aria-expanded"),"false");
  assert.equal(search.value,"metro");
  const beforeOrder = window.location.href;
  order[1].click();
  assert.deepEqual(modelGroup.children.map(node=>node.textContent || node.dataset.value),
    ["","Anthropic","claude-opus-5-5","OpenAI","gpt-6-3-astra","unknown"]);
  assert.equal(order[1]["aria-pressed"], "true");
  assert.equal(model[1]["aria-pressed"], "true");
  assert.equal(window.location.href, beforeOrder);
  assert.deepEqual(cards.map(x=>x.hidden),[false,true,true,true]);
  order[0].click();
  assert.deepEqual(modelGroup.children, model);

  genre[2].click();
  assert.equal(count.textContent,"0");
  assert.equal(empty.hidden,false);
  assert.match(window.location.href,/genre=puzzle/);
  model[3].click();
  search.value="number";
  search.input({isComposing:true});
  assert.equal(count.textContent,"0");
  search.compositionend({});
  assert.deepEqual(cards.map(x=>x.hidden),[true,true,true,false]);
  assert.equal(recent.hidden,true);
  toggle.click();
  assert.equal(toggle.getAttribute("aria-expanded"),"true");
  toggle.click();
  assert.equal(toggle.getAttribute("aria-expanded"),"false");
  reset.click();
  assert.equal(count.textContent,"4");
  assert.equal(recent.hidden,false);
  assert.equal(window.location.href,"https://example.test/?keep=1#games");
  assert.equal(search.focused,true);
  window.location.href="https://example.test/?model=claude-opus-5-5&genre=invalid";
  window.popstate();
  assert.equal(genre[0]["aria-pressed"],"true");
  assert.deepEqual(cards.map(x=>x.hidden),[true,false,false,true]);
});

test("catalog uses one set of accessible filter controls with translated search", () => {
  const zh = fs.readFileSync("_site/zh/index.html", "utf8");
  const ar = fs.readFileSync("_site/ar/index.html", "utf8");
  assert.match(zh, /aria-label="搜索游戏或作者"/);
  assert.match(ar, /dir="rtl"/);
  assert.match(ar, /aria-label="ابحث عن لعبة أو منشئ"/);
  assert.equal((zh.match(/data-facet="device"/g) || []).length, 1);
  assert.match(zh, /<aside class="catalog-sidebar"/);
  assert.match(zh, /data-search[^]*data-sidebar[^]*data-catalog-grid/);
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
    assert.match(detail, /<a class="btn primary" data-original-play="[a-z0-9-]+" href="https:\/\/[^"]+" target="_blank" rel="external noopener noreferrer">/);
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
      assert.ok(html.includes(`href="${game.url.replace(/&/g, "&amp;")}" target="_blank"`));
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

test("editorial homepage serves localised picks in static HTML without heavy media", () => {
  const launch = fs.readFileSync("editor_picks.py", "utf8").match(/^LAUNCH_PICK = "([a-z0-9-]+)"$/m)?.[1];
  const isLaunchEligible = launch && fs.existsSync(`games/${launch}.json`) && fs.existsSync(`_site/previews/${launch}.webp`) && (() => {
    const entry = JSON.parse(fs.readFileSync(`games/${launch}.json`, "utf8"));
    return entry.preview_source && (entry.preview_kind ?? "gameplay") === "gameplay";
  })();
  for (const locale of ["", "zh/", "es/", "ar/"]) {
    const html = fs.readFileSync("_site/"+locale+"index.html","utf8");
    const deck = html.match(/<section class="feature-deck"[^]*?<\/section>/)[0];
    assert.match(deck, /class="deck-browse" href="#games"/);
    assert.match(html, /class="catalog-head" id="games" tabindex="-1"/);
    assert.equal((deck.match(/fetchpriority="high"/g)||[]).length, 1);
    assert.equal((deck.match(/loading="eager"/g)||[]).length, 3);
    assert.equal((deck.match(/data:image\/webp;base64,/g)||[]).length, 3);
    assert.doesNotMatch(deck, /<video|<iframe|<script/);
    const localPicks = [locale === "es/" ? "uno-serra-do-sol" : "embervale", "aurelia-isle-of-light", "storm-run"];
    const local = [...new Set(isLaunchEligible ? [launch, ...localPicks] : localPicks)].slice(0, 3);
    assert.match(deck, new RegExp(`deck-lead" data-feature-pick="${local[0]}" data-feature-slot="1"`));
    assert.deepEqual([...deck.matchAll(/href="games\/([^/]+)\/" target="_blank"/g)].map(match => match[1]), local);
    for(const slug of local) {
      assert.ok(deck.includes('href="games/'+slug+'/" target="_blank"'));
      assert.ok(deck.includes("previews/"+slug+".webp"));
      assert.ok(fs.statSync("_site/previews/"+slug+".webp").size < 50 * 1024);
    }
  }
  assert.match(fs.readFileSync("_site/zh/index.html","utf8"),/编辑精选/);
  assert.match(fs.readFileSync("_site/ar/index.html","utf8"),/اختيارات المحررين/);
});

test("all language homepages prioritize sourced gameplay previews, keeping other games searchable", () => {
  const slugs = fs.readdirSync("games").filter(name => name.endsWith(".json")).map(name => name.slice(0,-5));
  const entries = new Map(slugs.map(slug => [slug, JSON.parse(fs.readFileSync(`games/${slug}.json`, "utf8"))]));
  const eligible = slug => {
    const entry = entries.get(slug);
    return Boolean(entry?.preview_source && entry.preview_kind !== "cover" && fs.existsSync(`_site/previews/${slug}.webp`));
  };
  for (const prefix of ["","zh/","zh-hant/","es/","pt/","fr/","de/","ja/","ko/","ar/","hi/","id/","ru/","it/","tr/"]) {
    const html = fs.readFileSync(`_site/${prefix}index.html`,"utf8");
    const picks = [...html.matchAll(/data-feature-pick="([^"]+)"/g)].map(match => match[1]);
    assert.equal(picks.length,3,prefix);
    assert.ok(picks.every(eligible),prefix);
    const top = html.split("<template data-catalog-reserve>")[0];
    const active = [...top.matchAll(/data-game-card="([^"]+)"/g)].map(match => match[1]);
    assert.equal(active.length,24,prefix);
    assert.ok(active.every(eligible),prefix);
    const ordered = [...html.matchAll(/data-game-card="([^"]+)" data-catalog-index="([0-9]+)"/g)].map(match => match[1]);
    assert.equal(ordered.length,entries.size,prefix);
    assert.deepEqual(ordered.map(eligible), [...entries.keys()].map(eligible).sort((a,b)=>Number(b)-Number(a)),prefix);
  }
});

test("initial image fetches are bounded while the rest of the grid stays lazy", () => {
  const html = fs.readFileSync("_site/zh/index.html", "utf8");
  const grid=html.split('data-catalog-grid>')[1].split('</div>\n<p class="catalog-empty"')[0];
  const images=[...grid.matchAll(/<img\b[^>]*>/g)].map(m=>m[0]);
  assert.equal(images.filter(img=>img.includes('loading="eager"')).length,4);
  assert.equal(images.filter(img=>img.includes('loading="lazy"')).length,images.length-4);
  assert.ok(images.some(img=>img.includes('srcset=')&&img.includes('360w')));
  for (const f of fs.readdirSync("_site/previews/small")) {
    assert.ok(fs.statSync("_site/previews/small/"+f).size < .85 * fs.statSync("_site/previews/"+f).size, f);
  }
});

test("Spanish editorial pilot keeps the original catalogue and a dedicated touch link", () => {
  const html = fs.readFileSync("_site/es/index.html","utf8");
  const deck = html.match(/<section class="feature-deck"[^]*?<\/section>/)[0];
  assert.match(deck, /Juega a algo nuevo hoy/);
  assert.match(deck, /previews\/small\/uno-serra-do-sol.webp 360w/);
  assert.match(html, /rel="canonical" href="https:\/\/gameshelf\.top\/es\/"/);
  assert.match(html.split("data-catalog-grid>")[1], /href="games\/embervale\/"/);
  const detail = fs.readFileSync("_site/es/games/uno-serra-do-sol/index.html","utf8");
  assert.ok(detail.includes('astra-6-3/mobile/?v=2" target="_blank"'));
});

test("directory reserves filter and search space in static HTML, before enhancement", () => {
  for (const prefix of ["", "zh/", "ar/"]) {
    const html = fs.readFileSync("_site/"+prefix+"index.html","utf8");
    assert.match(html, /data-sidebar>/);
    assert.match(html, /data-summary>/);
    assert.match(html, /data-search-wrap>/);
    assert.match(html, /data-search disabled>/);
    assert.match(html, /aria-controls="catalog-facets" aria-expanded="false" data-panel-toggle disabled/);
    assert.match(html, /<fieldset[^>]+data-filters disabled>/);
  }
  const js=fs.readFileSync("_site/catalog.js","utf8");
  assert.match(js,/toggle.disabled = filters.disabled = search.disabled = false/);
  assert.doesNotMatch(js,/sidebar.hidden|searchWrap.hidden/);
});

test("large catalog has distinct, localized and directly crawlable pages", () => {
  const games = fs.readdirSync("games").filter(f=>f.endsWith(".json")).length;
  if (games <= 24) return;
  for (const prefix of ["","zh/","ar/"]) {
    const home = fs.readFileSync("_site/"+prefix+"index.html","utf8");
    const later = fs.readFileSync("_site/"+prefix+"page/2/index.html","utf8");
    const grid = html => html.split("data-catalog-grid>")[1].split("<template data-catalog-reserve>")[0];
    const slugs = html => [...grid(html).matchAll(/data-game-card="([^"]+)"/g)].map(m=>m[1]);
    const first = slugs(home), second = slugs(later);
    assert.equal(first.length,24);
    assert.equal(second.length,Math.min(24,games-24));
    assert.ok(second.every(slug=>!first.includes(slug)));
    assert.match(home,/href="\.\/page\/2\/#games" rel="next"/);
    assert.match(later,/href="\.\.\/\.\.\/#games" rel="prev"/);
    assert.ok(later.includes('rel="canonical" href="https://gameshelf.top/'+prefix+'page/2/"'));
    assert.ok(later.includes('hreflang="zh-Hans" href="https://gameshelf.top/zh/page/2/"'));
    assert.ok(later.includes('href="../../games/'+second[0]+'/"'));
    assert.ok(later.includes('data-catalog-page="2" href="../../page/2/#games"'));
  }
  assert.match(fs.readFileSync("_site/sitemap.xml","utf8"),/https:\/\/gameshelf\.top\/zh\/page\/2\//);
});

test("NIGHTSHIFT same-brief comparison is canonical, localized, and links original builds", () => {
  const route = 'nightshift-model-comparison/';
  for (const prefix of ["","zh/","es/","ar/"]) {
    const html = fs.readFileSync("_site/"+prefix+route+"index.html","utf8");
    assert.equal((html.match(/class="topic-card"/g)||[]).length, 2);
    for (const variant of ["gemini","fable"]) {
      assert.ok(html.includes(`href="https://lab.edizegemercan.com/play/${variant}/" target="_blank"`));
      const detail=fs.readFileSync("_site/"+prefix+"games/nightshift-"+variant+"/index.html","utf8");
      assert.ok(detail.includes(`href="../../${route}"`));
    }
    assert.ok(html.includes(`rel="canonical" href="https://gameshelf.top/${prefix}${route}"`));
    assert.ok(html.includes("Gemini 4 Carbon")&&html.includes("Claude Fable 5.2"));
  }
  assert.ok(fs.readFileSync("_site/sitemap.xml","utf8").includes("https://gameshelf.top/zh/"+route));
});

test("new gameplay detail shots select the high-resolution image when needed", () => {
  for (const [slug, width, height] of [
    ["water-ring-toss",1280,720],["klarbase",1280,800],
    ["hearthlight",960,540],["cinderwatch",1280,720],
  ]) {
    const detail = fs.readFileSync("_site/ja/games/"+slug+"/index.html","utf8");
    assert.ok(detail.includes("previews/detail/"+slug+".webp"),slug);
    assert.ok(detail.includes(`width="${width}" height="${height}"`),slug);
  }
  const home = fs.readFileSync("_site/ja/index.html","utf8");
  assert.doesNotMatch(home,/previews\/detail\//);
});

test("localized cards show a concise gameplay description, with the original title available for search", () => {
  const slash = (route) => fs.readFileSync(`_site/${route}index.html`, "utf8");
  for (const [locale, title] of [["zh/", "青蛙渡船"], ["zh-hant/", "青蛙渡船"], ["", "Frog Ferry"]]) {
    const home = slash(locale);
    const card = home.match(/<article class="catalog-card" data-game-card="frog-ferry"[^]*?<\/article>/)[0];
    assert.ok(card.includes(`<h3>${title}</h3>`), locale);
    assert.match(card, /data-original-title="Frog Ferry"/);
    assert.match(card, /class="card-description">[^<]{8,}/);
    const detail = slash(locale + "games/frog-ferry/");
    assert.match(detail, new RegExp(`data-game-title>${title}</h1>`));
    if (locale) assert.match(detail, /class="original-title"><bdi>Frog Ferry<\/bdi>/);
    assert.ok(detail.includes(`<title>${title} | Game Shelf</title>`));
    const schema = JSON.parse(detail.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1]);
    assert.equal(schema.mainEntity.name,title);
    if(locale) assert.equal(schema.mainEntity.alternateName,"Frog Ferry");
  }
  const es = slash("es/").match(/<article class="catalog-card" data-game-card="frog-ferry"[^]*?<\/article>/)[0];
  assert.match(es,/Rema por el estanque/);
  assert.match(fs.readFileSync("assets/catalog.js","utf8"), /card\.dataset\.originalTitle/);
});

test("paging scrolls to the catalog without outlining its non-interactive fragment target", () => {
  const home = fs.readFileSync("_site/zh/page/2/index.html","utf8");
  const css = fs.readFileSync("assets/style.css","utf8");
  assert.match(home, /class="catalog-head" id="games" tabindex="-1"/);
  assert.match(home, /href="[^"]*page\/3\/#games"/);
  assert.match(home, /aria-current="page"/);
  assert.match(css, /\.catalog-head#games:focus\{outline:none\}/);
  assert.match(css, /\.catalog-search:focus-within\{outline:2px solid/);
});

test("model filters default to verified release order in generated HTML", () => {
  const zh = fs.readFileSync("_site/zh/index.html", "utf8");
  assert.match(zh, /data-order="latest" aria-pressed="true">最新发布/);
  assert.match(zh, /data-order="provider" aria-pressed="false">按厂商/);
  const group = zh.match(/data-facet="model">([^]*?)<\/div>/)[1];
  const order = Array.from(group.matchAll(/data-value="([^"]*)"/g), m => m[1]);
  const releaseSource = fs.readFileSync("model_filter.py", "utf8");
  const releases = new Map([...releaseSource.matchAll(/"([a-z0-9-]+)": "(\d{4}-\d{2}-\d{2})"/g)].map(m => [m[1],m[2]]));
  assert.equal(order[0], "");
  const known = order.slice(1,-1).map(slug => releases.get(slug) ?? "");
  assert.deepEqual(known, [...known].sort().reverse(), "known dated models must precede undated models in newest-first order");
  assert.ok(releases.has("hunyuan-hy4-1-flash") && order.includes("hunyuan-hy4-1-flash"));
  assert.equal(order.at(-1), "unknown");
  assert.equal(order.length, new Set(order).size);
});

test('Opus model topic uses actual localized gameplay examples and canonical urls', () => {
  for (const [locale, picks] of [
    ['', ['last-rewind-video', 'ham-sandwich']],
    ['zh/', ['last-rewind-video', 'ham-sandwich']],
    ['es/', ['cuatro-en-raya', 'pase-al-hueco']],
    ['ja/', ['hodomari-lights', 'moglass']],
    ['tr/', ['vapurda-simit-opus', 'gelgit']],
  ]) {
    const html = fs.readFileSync('_site/' + locale + 'claude-opus-5-6-games/index.html', 'utf8');
    assert.match(html, /Claude Opus 5\.6/);
    assert.ok(html.includes('https://gameshelf.top/' + locale + 'claude-opus-5-6-games/'));
    for (const slug of picks) assert.ok(html.includes('href="../games/' + slug + '/"'), locale + slug);
    if (locale === 'tr/') assert.ok(html.indexOf('href="../games/vapurda-simit-opus/"') < html.indexOf('href="../games/tire-money/"'));
    if (locale === 'es/') assert.ok(html.indexOf('href="../games/cuatro-en-raya/"') < html.indexOf('href="../games/tire-money/"'));
  }
});
