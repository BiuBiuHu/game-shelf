const assert = require("node:assert/strict");
const { readFileSync, existsSync } = require("node:fs");
const { test } = require("node:test");
const locales = ["","zh/","zh-hant/","es/","pt/","fr/","de/","ja/","ko/","ar/","hi/","id/","ru/","it/","tr/"];
const titles = new Set();
const route = "same-brief-challenges/";
const rounds = ["nightshift-model-comparison/","ai-tower-defense-comparison/","ai-racing-game-comparison/","rockfield-3d-model-comparison/"];
const registry = JSON.parse(readFileSync("same_brief_rounds.json", "utf8"));
const newRounds = registry.map(x => x.key + "-model-comparison/");
const publishedRounds = [rounds[3], ...rounds.slice(0,3), ...newRounds];
const builds = 12 + registry.reduce((count, round) => count + round.slugs.length, 0);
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
test("all registered rounds are linked from the column and remain independently crawlable", () => {
  const base = "https://gameshelf.top/";
  const sitemap = readFileSync("_site/sitemap.xml","utf8");
  for (const lang of locales) {
    const page = read(lang+route);
    assert.ok(sitemap.includes(`<loc>${base}${lang}${route}</loc>`));
    assert.deepEqual(schema(page).mainEntity.itemListElement.map(x=>x.url), publishedRounds.map(r=>base+lang+r));
    for (const round of publishedRounds) {
      assert.ok(page.includes(`href="../${round}"`));
      assert.ok(sitemap.includes(`<loc>${base}${lang}${round}</loc>`));
      assert.match(read(lang+round), /href="\.\.\/same-brief-challenges\//);
    }
    const pictures = [...page.matchAll(/<img src="([^"]*previews\/[^"]+)"[^>]+>/g)];
    assert.equal(pictures.length,publishedRounds.length*2);
    assert.ok(pictures.every(m=>existsSync("_site/"+m[1].replace(/^(?:\.\.\/)+/,""))));
    assert.doesNotMatch(page, /<iframe|<video/);
  }
});


test("the directory lists compact round cards and direct original play is on each independent page", () => {
  const sections = ["rockfield-3d","nightshift", "tower-defense", "racing", ...registry.map(x=>x.key)];
  for (const lang of locales) {
    const page = read(lang+route);
    assert.doesNotMatch(page,/data-challenge-play|class="topic-card"/,lang);
    assert.deepEqual([...page.matchAll(/class="challenge-index-card" id="round-([^"]+)"/g)].map(x=>x[1]),sections,lang);
    let count=0;
    for (const round of publishedRounds) {
      assert.ok(page.includes('href="../'+round+'"'),lang+round);
      const detail=read(lang+round);
      const cards=[...detail.matchAll(/data-challenge-play="([^"]+)" href="([^"]+)" target="_blank" rel="noopener noreferrer"/g)];
      assert.ok(cards.length>=2,lang+round);
      for (const [,slug,url] of cards) assert.equal(url,JSON.parse(readFileSync(`games/${slug}.json`,"utf8")).url);
      count+=cards.length;
    }
    assert.equal(count,builds,lang);
    const touch = JSON.parse(readFileSync("games/uno-serra-do-sol.json","utf8")).mobile_url;
    assert.ok(read(lang+rounds[2]).includes(`href="${touch}" target="_blank"`));
    assert.ok(read(lang+rounds[2]).includes('href="https://viktorkav.com.br/apoio/uno-com-escada/astra-6-3/mobile/?modo=leve" target="_blank"'));
    assert.match(read(lang+"games/uno-serra-do-sol/"), /WebGL[ -]2/, lang);
    assert.doesNotMatch(page,/iframe|<video|<details|role="tablist"/);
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
    ...registry.map(round => [round.key + "-model-comparison/", round.slugs]),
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

test("registered rounds link model pages, source, distinct original games and real localized social metadata", () => {
  for (const lang of locales) {
    for (const round of registry) {
      const pageRoute = round.key + "-model-comparison/";
      const page = read(lang + pageRoute);
      assert.ok(page.includes("https://gameshelf.top/" + lang + pageRoute), lang+round.key);
      const escapedSource = round.source.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll("'", "&#x27;");
      assert.ok(page.includes('href="' + escapedSource + '"'), lang+round.key);
      assert.match(page, /aria-current="location" data-i18n="challenges"|data-i18n="challenges" aria-current="location"/);
      assert.match(page, /property="og:image"/);
      const ids = new Set();
      const urls = new Set();
      const selectors = new Set();
      for (const slug of round.slugs) {
        const entry = JSON.parse(readFileSync("games/"+slug+".json","utf8"));
        ids.add(entry.models[0]);
        urls.add(entry.url);
        if (round.shared_launch === true) {
          assert.equal(entry.url, round.source);
          assert.equal(entry.creator, round.creator);
          assert.ok(entry.launch_variant);
          selectors.add(entry.launch_variant);
          assert.ok(page.includes('<bdi>'+entry.launch_variant+'</bdi></a>'));
        }
        assert.ok(entry.creator && entry.evidence_url,slug);
        assert.ok(page.includes(entry.url), lang+slug);
        assert.ok(page.includes('/previews/'+slug+'.webp"'), lang+slug);
        assert.ok(read(lang+entry.models[0]+"-games/").includes('href="../'+pageRoute+'"'),lang+slug);
      }
      assert.ok(ids.size>=2);
      if (round.shared_launch === true) {
        assert.equal(urls.size,1);
        assert.equal(selectors.size,round.slugs.length);
      } else {
        assert.equal(urls.size,round.slugs.length);
      }
      assert.equal(schema(page).mainEntity.itemListElement.length,round.slugs.length);
    }
  }
});

test("Magnet League model labels match the original CmdBench version URLs", () => {
  const versions = [
    ["magnet-league-opus", "claude-opus-5-6-max", "claude-opus-5-6"],
    ["magnet-league-sonnet", "claude-sonnet-5-6-max", "claude-sonnet-5-6"],
    ["magnet-league-astra", "gpt-6-3-astra-xhigh", "gpt-6-3-astra"],
    ["magnet-league-muse", "muse-glimmer-1-5-xhigh", "muse-glimmer-1-5"]
  ];
  for (const [slug, build, model] of versions) {
    const entry = JSON.parse(readFileSync(`games/${slug}.json`, "utf8"));
    assert.equal(entry.url, `https://cmdbench.com/gaming/magnet-league/${build}/build/`);
    assert.deepEqual(entry.models, [model]);
    assert.ok(registry.find(round => round.key === "magnet-league").slugs.includes(slug));
  }
  for (const lang of locales) {
    const compare = read(lang + "magnet-league-model-comparison/");
    for (const [slug] of versions) assert.ok(compare.includes(`data-challenge-play="${slug}"`));
  }
});

test("Christmas Express Muse retains original model, playable-demo limitation and round", () => {
  const slug="christmas-express-muse";
  const entry=JSON.parse(readFileSync("games/"+slug+".json","utf8"));
  assert.deepEqual(entry.models,["muse-glimmer-1-5"]);
  assert.equal(entry.url,"https://cmdbench.com/gaming/christmas-express/muse-glimmer-1-5-xhigh/build/");
  assert.match(entry.description,/unavoidable bridge failure/);
  assert.ok(registry.find(r=>r.key==="christmas-express").slugs.includes(slug));
  for(const lang of locales) assert.ok(read(lang+"christmas-express-model-comparison/").includes('data-challenge-play="'+slug+'"'));
});

test("Planet Smasher Gemini Helium uses its own original version and model evidence", () => {
  const slug="planet-smasher-helium";
  const entry=JSON.parse(readFileSync("games/"+slug+".json","utf8"));
  assert.deepEqual(entry.models,["gemini-helium"]);
  assert.equal(entry.url,"https://cmdbench.com/gaming/planet-smasher/gemini-helium-xhigh/build/");
  assert.ok(registry.find(r=>r.key==="planet-smasher").slugs.includes(slug));
  for(const lang of locales) assert.ok(read(lang+"planet-smasher-model-comparison/").includes('data-challenge-play="'+slug+'"'));
});

test("Planet Smasher Muse retains its own model attribution and source", () => {
  const slug="planet-smasher-muse";
  const entry=JSON.parse(readFileSync("games/"+slug+".json","utf8"));
  assert.deepEqual(entry.models,["muse-glimmer-1-5"]);
  assert.equal(entry.url,"https://cmdbench.com/gaming/planet-smasher/muse-glimmer-1-5-xhigh/build/");
  assert.ok(registry.find(r=>r.key==="planet-smasher").slugs.includes(slug));
  for(const lang of locales) assert.ok(read(lang+"planet-smasher-model-comparison/").includes('data-challenge-play="'+slug+'"'));
});

test("Planet Smasher Astra uses its original source and correct model", () => {
  const slug="planet-smasher-astra";
  const entry=JSON.parse(readFileSync("games/"+slug+".json","utf8"));
  assert.deepEqual(entry.models,["gpt-6-3-astra"]);
  assert.equal(entry.url,"https://cmdbench.com/gaming/planet-smasher/gpt-6-3-astra-xhigh/build/");
  assert.ok(registry.find(r=>r.key==="planet-smasher").slugs.includes(slug));
  for(const lang of locales) assert.ok(read(lang+"planet-smasher-model-comparison/").includes('data-challenge-play="'+slug+'"'));
});

test("Blizzard Drift Astra uses its original source and correct model", () => {
  const slug="blizzard-drift-astra";
  const entry=JSON.parse(readFileSync("games/"+slug+".json","utf8"));
  assert.deepEqual(entry.models,["gpt-6-3-astra"]);
  assert.equal(entry.url,"https://cmdbench.com/gaming/blizzard-drift/gpt-6-3-astra-xhigh/build/");
  assert.ok(registry.find(r=>r.key==="blizzard-drift").slugs.includes(slug));
  for(const lang of locales) assert.ok(read(lang+"blizzard-drift-model-comparison/").includes('data-challenge-play="'+slug+'"'));
});

test("Blizzard Drift Muse uses its original source and correct model", () => {
  const slug="blizzard-drift-muse";
  const entry=JSON.parse(readFileSync("games/"+slug+".json","utf8"));
  assert.deepEqual(entry.models,["muse-glimmer-1-5"]);
  assert.equal(entry.url,"https://cmdbench.com/gaming/blizzard-drift/muse-glimmer-1-5-xhigh/build/");
  assert.ok(registry.find(r=>r.key==="blizzard-drift").slugs.includes(slug));
  for(const lang of locales) assert.ok(read(lang+"blizzard-drift-model-comparison/").includes('data-challenge-play="'+slug+'"'));
});

test("Blizzard Drift Gemini Helium retains its original source and extra-instruction disclosure", () => {
  const slug="blizzard-drift-helium";
  const entry=JSON.parse(readFileSync("games/"+slug+".json","utf8"));
  assert.deepEqual(entry.models,["gemini-helium"]);
  assert.equal(entry.url,"https://cmdbench.com/gaming/blizzard-drift/gemini-helium-xhigh/build/");
  assert.match(entry.description,/additional workspace-only instruction/);
  assert.ok(registry.find(r=>r.key==="blizzard-drift").slugs.includes(slug));
  for(const lang of locales) assert.ok(read(lang+"blizzard-drift-model-comparison/").includes('data-challenge-play="'+slug+'"'));
});

test("Marble Mayhem Astra and Sonnet share the original brief and independently verified screenshots", () => {
  const slug="marble-mayhem-astra";
  const entry=JSON.parse(readFileSync("games/"+slug+".json","utf8"));
  assert.deepEqual(entry.models,["gpt-6-3-astra"]);
  assert.equal(entry.url,"https://cmdbench.com/gaming/marble-mayhem/gpt-6-3-astra-xhigh/build/");
  assert.deepEqual(registry.find(r=>r.key==="marble-mayhem").slugs,["marble-mayhem-sonnet",slug,"marble-mayhem-opus","marble-mayhem-helium"]);
  for(const lang of locales) {
    const html=read(lang+"marble-mayhem-model-comparison/");
    for (const variant of ["marble-mayhem-sonnet",slug]) assert.ok(html.includes('data-challenge-play="'+variant+'"'));
  }
});

test("Marble Mayhem Opus retains its original model and author-reported flicker", () => {
  const slug="marble-mayhem-opus";
  const entry=JSON.parse(readFileSync("games/"+slug+".json","utf8"));
  assert.deepEqual(entry.models,["claude-opus-5-6"]);
  assert.equal(entry.url,"https://cmdbench.com/gaming/marble-mayhem/claude-opus-5-6-max/build/");
  assert.match(entry.description,/author reports brief desktop rendering flicker/);
  for(const lang of locales) assert.ok(read(lang+"marble-mayhem-model-comparison/").includes('data-challenge-play="'+slug+'"'));
});

test("Marble Mayhem Gemini Helium has a distinct original, screenshot and extra-instruction disclosure", () => {
  const slug="marble-mayhem-helium";
  const entry=JSON.parse(readFileSync("games/"+slug+".json","utf8"));
  assert.deepEqual(entry.models,["gemini-helium"]);
  assert.equal(entry.url,"https://cmdbench.com/gaming/marble-mayhem/gemini-helium-xhigh/build/");
  assert.match(entry.description,/additional workspace-only instruction/);
  assert.equal(entry.preview_kind,"gameplay");
  for(const lang of locales) assert.ok(read(lang+"marble-mayhem-model-comparison/").includes('data-challenge-play="'+slug+'"'));
});

test("Mannequin Night Opus and Astra have a shared brief, independent playable links and real screenshots", () => {
  const op="mannequin-night-opus", ast="mannequin-night-astra";
  const entry=JSON.parse(readFileSync("games/"+op+".json","utf8"));
  assert.deepEqual(entry.models,["claude-opus-5-6"]);
  assert.equal(entry.url,"https://cmdbench.com/gaming/mannequin-night/claude-opus-5-6-max/build/");
  assert.deepEqual(registry.find(r=>r.key==="mannequin-night").slugs,[op,ast,"mannequin-night-sonnet","mannequin-night-helium","mannequin-night-muse"]);
  for(const lang of locales) {
    const html=read(lang+"mannequin-night-model-comparison/");
    for(const slug of [op,ast,"mannequin-night-sonnet","mannequin-night-helium","mannequin-night-muse"]) assert.ok(html.includes('data-challenge-play="'+slug+'"'));
  }
});

test("Mannequin Night Sonnet keeps its own original and verified model", () => {
  const slug="mannequin-night-sonnet";
  const entry=JSON.parse(readFileSync("games/"+slug+".json","utf8"));
  assert.deepEqual(entry.models,["claude-sonnet-5-6"]);
  assert.equal(entry.url,"https://cmdbench.com/gaming/mannequin-night/claude-sonnet-5-6-max/build/");
  assert.equal(entry.preview_kind,"gameplay");
});

test("Mannequin Night Gemini preserves original model and workspace prompt caveat", () => {
  const slug="mannequin-night-helium";
  const entry=JSON.parse(readFileSync("games/"+slug+".json","utf8"));
  assert.deepEqual(entry.models,["gemini-helium"]);
  assert.equal(entry.url,"https://cmdbench.com/gaming/mannequin-night/gemini-helium-xhigh/build/");
  assert.match(entry.description,/additional workspace-only instruction/);
  assert.equal(entry.preview_kind,"gameplay");
  for(const lang of locales) assert.ok(read(lang+"mannequin-night-model-comparison/").includes('data-challenge-play="'+slug+'"'));
});

test("Mannequin Night Muse keeps its independent model, gameplay and PC controls", () => {
  const slug="mannequin-night-muse";
  const entry=JSON.parse(readFileSync("games/"+slug+".json","utf8"));
  assert.deepEqual(entry.models,["muse-glimmer-1-5"]);
  assert.deepEqual(entry.devices,["pc"]);
  assert.equal(entry.url,"https://cmdbench.com/gaming/mannequin-night/muse-glimmer-1-5-xhigh/build/");
  assert.equal(entry.preview_kind,"gameplay");
  for(const lang of locales) assert.ok(read(lang+"mannequin-night-model-comparison/").includes('data-challenge-play="'+slug+'"'));
});
