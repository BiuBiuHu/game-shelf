const { test } = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const source = fs.readFileSync("assets/i18n.js", "utf8");

function start(languages, store = new Map(), options = {}) {
  const listeners = {};
  const events = {};
  const makeNode = () => ({ dataset: {}, children: [], append(item) { this.children.push(item); },
    addEventListener(name, handler) { this[name] = handler; }, setAttribute(name, value) { this[name] = value; }
  });
  const control = makeNode(), picker = makeNode(), root = {dataset: options.page || {}};
  const label = { dataset: { i18n: "browse" } }, game = { dataset: { i18n: "cloudTitle" } };
  const status = makeNode(), share = makeNode();
  const document = { documentElement: root, createElement: makeNode,
    querySelector: (selector) => ({ "[data-language-select]": picker, "[data-language-control]": control,
      "[data-game-title]": game, "[role=status]": status, "[data-share]": share,
      'link[rel="canonical"]': { href: "https://example.test/games/cloudtail/" } }[selector]),
    querySelectorAll: (selector) => selector === "[data-i18n]" ? [label, game] : selector.includes("alternate") ? (options.versions || []) : []
  };
  const navigator = { languages, language: languages[0],
    clipboard: { async writeText(url) { events.clipboard = url; } }
  };
  const localStorage = {
    getItem(k) { if(options.noStorage) throw new Error("blocked"); return store.get(k) ?? null; },
    setItem(k,v) { if(options.noStorage) throw new Error("blocked"); store.set(k,v); },
    removeItem(k) { store.delete(k); }
  };
  vm.runInNewContext(source, { document, navigator, localStorage, URL, window: { location: { href: options.url || "https://example.test/", assign(url) { events.navigation = url; } }, addEventListener: (key, h) => { listeners[key] = h; } } });
  return { root, picker, game, label, status, share, events, document, navigator, listeners,
    choose(value) { picker.value = value; picker.change(); } };
}
test("uses the first supported device language with region and script handling", () => {
  for (const [given, want] of [[["nl-NL","es-MX"],"es"],[["zh-CN"],"zh-Hans"],[["zh-HK"],"zh-Hant"],
    [["zh-Hans-TW"],"zh-Hans"],[["zh-Hant-CN"],"zh-Hant"],[["pt-BR"],"pt"],[["ja-JP"],"ja"],
    [["ar-SA"],"ar"],[["en-US","ja"],"en"],[["unknown"],"en"],[["constructor"],"en"]]) {
    const {root,picker} = start(given);
    assert.equal(root.lang,want);
    assert.equal(root.dir,want==="ar"?"rtl":"ltr");
    assert.equal(picker.children.length,15);
  }
});
test("manual preference survives another page load, and Auto resumes detection", () => {
  const store = new Map();
  const first = start(["es-MX"], store);
  first.choose("zh-Hans");
  assert.equal(first.game.textContent,"云尾快递");
  const next = start(["fr-CA"], store);
  assert.equal(next.root.lang,"zh-Hans");
  next.choose("auto");
  assert.equal(next.root.lang,"fr");
  next.navigator.languages = ["ar"];
  next.listeners.languagechange();
  assert.equal(next.root.dir,"rtl");
  assert.equal(start(["ja"], store).root.lang,"ja");
});
test("unavailable storage does not disable picker or localized clipboard feedback", async () => {
  const view = start(["en-US"],new Map(),{noStorage:true});
  view.choose("zh-Hant");
  assert.equal(view.label.textContent,"瀏覽遊戲");
  await view.share.click();
  assert.equal(view.events.clipboard,"https://example.test/games/cloudtail/");
  assert.equal(view.status.textContent,"已複製遊戲連結。");
});

test("static variants honor intentional deep links, auto-detect on home, and keep filters when switching", () => {
  const versions = [{hreflang:"es", href:"https://example.test/es/"}, {hreflang:"ja",href:"https://example.test/ja/"}];
  const v = start(["es-MX"],new Map(),{page:{localized:"en",autoLocale:"true"},versions,url:"https://example.test/?model=gemini-4-neon#games"});
  assert.equal(v.events.navigation,"https://example.test/es/?model=gemini-4-neon#games");
  const direct = start(["en-US"],new Map(),{page:{localized:"ar",autoLocale:"false"},versions,url:"https://example.test/ar/?genre=puzzle"});
  assert.equal(direct.root.lang,"ar");
  assert.equal(direct.root.dir,"rtl");
  assert.equal(direct.events.navigation,undefined);
  direct.choose("ja");
  assert.equal(direct.events.navigation,"https://example.test/ja/?genre=puzzle");
});

test("manual language changes keep catalog filters without replaying the Browse games jump", () => {
  const search = "?q=cloud&genre=exploration&model=gemini-4-neon&device=pc&p=2";
  const view = start(["en-US"],new Map(),{
    page:{localized:"es",autoLocale:"false"},
    versions:[{hreflang:"tr",href:"https://example.test/tr/page/2/"}],
    url:"https://example.test/es/page/2/"+search+"#games",
  });
  view.choose("tr");
  assert.equal(view.events.navigation,"https://example.test/tr/page/2/"+search);
});
test("language picker keeps real deep links and Auto does not replay the catalog jump", () => {
  const model = start(["en-US"],new Map(),{
    page:{localized:"tr",autoLocale:"false"},
    versions:[{hreflang:"ja",href:"https://example.test/ja/claude-games/"}],
    url:"https://example.test/tr/claude-games/#creator-prompts",
  });
  model.choose("ja");
  assert.equal(model.events.navigation,"https://example.test/ja/claude-games/#creator-prompts");

  const catalog = start(["ja-JP"],new Map(),{
    page:{localized:"tr",autoLocale:"false"},
    versions:[{hreflang:"ja",href:"https://example.test/ja/"}],
    url:"https://example.test/tr/?device=mobile#games",
  });
  catalog.choose("auto");
  assert.equal(catalog.events.navigation,"https://example.test/ja/?device=mobile");
});
