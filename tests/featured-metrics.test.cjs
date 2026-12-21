const { test } = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const child = require("node:child_process");
const os = require("node:os");
const path = require("node:path");
const script = fs.readFileSync("assets/featured-metrics.js", "utf8");

function harness(href, options = {}) {
  const handlers = {};
  const node = (dataset, link) => ({
    dataset, href: link, addEventListener(type, handler) { handlers[type] = handler; },
  });
  const card = node({ featurePick: "klarbase", featureSlot: "2" }, "https://gameshelf.top/zh/games/klarbase/");
  const play = node({ originalPlay: "klarbase" }, "https://klarbase.dev/");
  const seen = [];
  let observer;
  const doc = {
    currentScript: { dataset: { endpoint: "https://events.gameshelf.top/featured-event" } },
    documentElement: { lang: "zh-Hans" },
    visibilityState: "visible",
    querySelectorAll(s) { return s === "[data-feature-pick]" ? (options.home ? [card] : []) : [play]; },
    addEventListener() {},
    referrer: options.referrer || "",
  };
  vm.runInNewContext(script, {
    URL, document: doc, location: new URL(href), window: { IntersectionObserver: true },
    matchMedia: () => ({ matches: true }),
    IntersectionObserver: class { constructor(fn){observer=fn;} observe(){} unobserve(){} },
    fetch: async (endpoint, args) => { seen.push({ endpoint, args, data: JSON.parse(args.body) }); },
  });
  return { card, play, seen, observer, fire(type, isTrusted = true, button = 0) {
    handlers[type]?.({ type, button, isTrusted, defaultPrevented: false });
  }};
}

test("visible impressions count once and a trusted tile click supplies non-identifying attribution", () => {
  const h = harness("https://gameshelf.top/zh/", {home:true});
  assert.equal(h.seen.length,0);
  h.observer([{target:h.card, isIntersecting:true, intersectionRatio:.35}]);
  assert.equal(h.seen.length,0);
  h.observer([{target:h.card, isIntersecting:true, intersectionRatio:.5}]);
  h.observer([{target:h.card, isIntersecting:true, intersectionRatio:.9}]);
  h.fire("click");
  assert.equal(h.seen.length,1);
  assert.deepEqual(h.seen[0].data,{name:"featured_impression",game:"klarbase",lang:"zh-Hans",slot:2,screen:"narrow"});
  assert.equal(h.seen[0].args.credentials,"omit");
  assert.equal(h.seen[0].args.referrerPolicy,"no-referrer");
  assert.equal(h.seen[0].args.keepalive,true);
  assert.equal(new URL(h.card.href).searchParams.get("gs_pick"),"zh-Hans.2.narrow");
});

test("only a trusted play click reached from a localized home is counted", () => {
  const detail = "https://gameshelf.top/zh/games/klarbase/?gs_pick=zh-Hans.2.narrow";
  const direct = harness(detail);
  direct.fire("click");
  assert.equal(direct.seen.length,0);
  const referred = harness(detail,{referrer:"https://gameshelf.top/zh/"});
  referred.fire("click",false);
  assert.equal(referred.seen.length,0);
  referred.fire("auxclick",true,1);
  referred.fire("click");
  assert.equal(referred.seen.length,1);
  assert.deepEqual(referred.seen[0].data,{name:"featured_play_click",game:"klarbase",lang:"zh-Hans",slot:2,screen:"narrow"});
  assert.equal(referred.play.href,"https://klarbase.dev/");
});

test("collector accepts bounded event fields but rejects foreign origin and arbitrary data", async () => {
  const { default: worker } = await import("../telemetry/worker.mjs");
  const rows = [];
  const env = { FEATURED: {writeDataPoint(x){rows.push(x);} }};
  const send=(body,origin="https://gameshelf.top",type="text/plain;charset=UTF-8") =>
    worker.fetch(new Request("https://events.gameshelf.top/featured-event",{method:"POST",headers:{origin,"Content-Type":type},body}),env);
  const data={name:"featured_play_click",game:"klarbase",lang:"ja",slot:1,screen:"wide"};
  const accepted=await send(JSON.stringify(data));
  assert.equal(accepted.status,204);
  assert.equal(accepted.headers.get("access-control-allow-origin"),"https://gameshelf.top");
  assert.deepEqual(rows,[{indexes:["klarbase"],blobs:["featured_play_click","klarbase","ja","wide"],doubles:[1]}]);
  assert.equal((await send(JSON.stringify(data),"https://example.org")).status,403);
  assert.equal((await send(JSON.stringify(data),undefined,"application/json")).status,415);
  assert.equal((await send(JSON.stringify({...data,slot:4}))).status,400);
  assert.equal((await send(JSON.stringify({...data,ip:"1.2.3.4"}))).status,400);
  assert.equal((await send(JSON.stringify({...data,game:"x".repeat(520)}))).status,400);
  assert.equal((await worker.fetch(new Request("https://events.gameshelf.top/featured-event"),env)).status,405);
  assert.equal(rows.length,1);
});

test("default site makes no metrics requests; explicit production enablement injects only catalog and detail routes", () => {
  const staging = fs.mkdtempSync(path.join(os.tmpdir(),"gameshelf-test-metrics-"));
  try {
    const read=(prefix,name) => fs.readFileSync(path.join(prefix,name,"index.html"),"utf8");
    assert.doesNotMatch(read("_site","zh"),/data-endpoint=/);
    const endpoint="https://events.gameshelf.top/featured-event";
    child.execFileSync("python3",["build.py","--out",staging,"--featured-telemetry-endpoint",endpoint]);
    const home=read(staging,"zh");
    assert.match(home,/data-feature-pick=/);
    assert.ok(home.includes(`data-endpoint="${endpoint}"`));
    assert.ok(read(staging,"ja/games/klarbase").includes('data-original-play="klarbase"'));
    assert.doesNotMatch(read(staging,"ar/rights"),/data-endpoint=/);
    assert.doesNotMatch(read(staging,"zh/page/2"),/data-endpoint=/);
  } finally { fs.rmSync(staging,{recursive:true,force:true}); }
});
