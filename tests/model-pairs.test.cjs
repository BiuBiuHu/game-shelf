const assert = require('node:assert/strict');
const {readFileSync, existsSync} = require('node:fs');
const {test} = require('node:test');
const locales = ['', 'zh/', 'zh-hant/', 'es/', 'pt/', 'fr/', 'de/', 'ja/', 'ko/', 'ar/', 'hi/', 'id/', 'ru/', 'it/', 'tr/'];
const hub = 'model-comparisons/';
const get = (prefix, route) => readFileSync(`_site/${prefix}${route}index.html`, 'utf8');
const game = slug => JSON.parse(readFileSync(`games/${slug}.json`,'utf8'));
const registry = JSON.parse(readFileSync('same_brief_rounds.json','utf8'));
const rounds = [
 ['ai-tower-defense-comparison/', ['emberwatch','emberheart','emberhold','lanternward']],
 ['ai-racing-game-comparison/', ['uno-serra-da-mata','uno-circuito-da-serra','uno-serra-do-lume','uno-serra-do-sol']],
 ['nightshift-model-comparison/', ['nightshift-fable','nightshift-gemini']],
 ['rockfield-3d-model-comparison/', ['rockfield-3d-astra','rockfield-3d']],
 ...registry.map(r=>[r.key+'-model-comparison/',r.slugs]),
];
const pairs = new Map();
for (const [route, slugs] of rounds) {
 const ids = [...new Set(slugs.map(s=>game(s).models[0]))].sort();
 for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){
  const key=ids[i]+' '+ids[j];
  if(!pairs.has(key))pairs.set(key,[]);
  pairs.get(key).push([route,slugs.filter(s=>[ids[i],ids[j]].includes(game(s).models[0]))]);
 }
}
const routeFor = pair => pair.replace(' ','-vs-')+'-game-comparison/';
const sitemap = readFileSync('_site/sitemap.xml','utf8');
const schema = p=>JSON.parse(p.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1]);
test('model comparison index is canonical in all locales, linked and covers each verified primary-model pair',()=>{
 for(const l of locales){
  const html=get(l,hub);
  const keys=[...html.matchAll(/data-model-pair="([^"]+)"/g)].map(m=>m[1]);
  assert.deepEqual(new Set(keys),new Set(pairs.keys()));
  assert.equal(keys.length,pairs.size);
  assert.ok(sitemap.includes(`<loc>https://gameshelf.top/${l}${hub}</loc>`));
  assert.ok(get(l,'same-brief-challenges/').includes(`href="../${hub}"`));
  assert.ok(get(l,'models/').includes(`href="../${hub}"`));
  for(const [k,rs] of pairs){
   const route=routeFor(k);
   const target=rs.length>=2?route:rs[0][0];
   assert.ok(html.includes(`href="../${target}"`));
   assert.equal(existsSync(`_site/${l}${route}index.html`),rs.length>=2);
  }
 }
});
test('each multi-round model pair groups real versions by theme and preserves play and evidence links',()=>{
 for(const l of locales)for(const [k,rs] of pairs){
  if(rs.length<2)continue;
  const route=routeFor(k), html=get(l,route);
  assert.ok(sitemap.includes(`<loc>https://gameshelf.top/${l}${route}</loc>`));
  assert.equal(schema(html).mainEntity.itemListElement.length,rs.length);
  assert.equal((html.match(/data-pair-round=/g)||[]).length,rs.length);
  for(const [round, slugs] of rs){
   const section=html.split(`data-pair-round="${round}"`)[1].split('</section>')[0];
   const actual=[...section.matchAll(/data-challenge-play="([^"]+)"/g)].map(m=>m[1]);
   assert.deepEqual(new Set(actual),new Set(slugs));
   assert.ok(section.includes(`href="../${round}"`));
   assert.ok(get(l,round).includes(`href="../${route}"`));
   for(const slug of slugs){assert.ok(section.includes(game(slug).url));assert.ok(section.includes(`previews/${slug}.webp`));}
  }
  for(const m of k.split(' '))assert.ok(get(l,m+'-games/').includes(`href="../${route}"`));
  assert.ok(html.includes(`href="../${hub}"`));
  if(rs.some(([r])=>r==='moonlit-sea-model-comparison/'))assert.match(html,/data-pair-round="moonlit-sea-model-comparison\/"[^]*?<p class="challenge-note">/);
 }
});
