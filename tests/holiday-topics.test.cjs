const assert = require('node:assert/strict');
const {test}=require('node:test');
const {readFileSync,existsSync}=require('node:fs');
const locales=['','zh/','zh-hant/','es/','pt/','fr/','de/','ja/','ko/','ar/','hi/','id/','ru/','it/','tr/'];
const route='christmas-games/';
const sitemap=readFileSync('_site/sitemap.xml','utf8');
const read=(l,r='')=>readFileSync('_site/'+l+r+'index.html','utf8');
test('Christmas games collection is localized, discoverable and has real creator-linked browser games',()=>{
 for(const l of locales){
  const page=read(l,route);
  assert.ok(sitemap.includes('<loc>https://gameshelf.top/'+l+route+'</loc>'));
  assert.ok(page.includes('rel="canonical" href="https://gameshelf.top/'+l+route+'"'));
  assert.equal((page.match(/hreflang=/g)||[]).length,16);
  assert.ok(page.includes('christmas-express-model-comparison/'));
  assert.ok(read(l).includes('data-seasonal-collection href="'+route+'"'));
  assert.ok(read(l,'models/').includes('href="../'+route+'"'));
  assert.ok(read(l,'claude-opus-5-6-games/').includes('href="../'+route+'"'));
  const items=JSON.parse(page.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1]).mainEntity.itemListElement;
  const curated=[...readFileSync("holiday_topics.py","utf8").match(/SLUGS = \(([\s\S]*?)\)/)[1].matchAll(/"([^"]+)"/g)].map(m=>m[1]);
  assert.deepEqual(items.map(item=>item.url.split("/").at(-2)),curated);
  assert.ok(items.some(item=>item.url.endsWith("/games/find-santa-in-korea/")));
  for(const {url} of items){
   const slug=url.split('/').at(-2);
   const game=JSON.parse(readFileSync('games/'+slug+'.json','utf8'));
   assert.ok(game.preview_source);
   assert.ok(existsSync('_site/previews/'+slug+'.webp'));
   assert.ok(page.includes('previews/'+slug+'.webp'));
   assert.ok(page.includes(game.url.replace(/&/g,"&amp;")));
   assert.ok(page.includes(game.evidence_url));
   assert.ok(read(l,'games/'+slug+'/').includes('data-seasonal-collection href="../../'+route+'"'));
  }
  assert.ok(page.includes('property="og:image"'));
  assert.ok(!page.includes('{{HEADING}}'));
 }
});

test('Christmas theme is local to its 15 routes, static and accessible',()=>{
 const css=readFileSync('_site/christmas-theme.css','utf8');
 const art=readFileSync('_site/christmas-scene.svg','utf8');
 assert.ok(css.includes('body[data-topic-theme="christmas"]'));
 assert.ok(css.includes('@media(max-width:640px)'));
 assert.ok(css.includes('[dir="rtl"]'));
 assert.ok(!css.includes('@keyframes'));
 assert.ok(!/https?:\/\//.test(css));
 assert.ok(art.startsWith('<svg'));
 assert.ok(Buffer.byteLength(css)+Buffer.byteLength(art)<12000);
 for(const l of locales){
  const html=read(l,route);
  assert.match(html,/data-topic-theme="christmas"/);
  assert.match(html,/christmas-theme\.css\?v=[a-f0-9]+/);
  assert.match(html,/<section class="seasonal-hero" aria-labelledby="seasonal-title"><h1 id="seasonal-title">/);
  for(const other of ['', 'models/', 'games/tinsel-line/', 'christmas-express-model-comparison/']){
   assert.ok(!read(l,other).includes('data-topic-theme="christmas"'));
   assert.ok(!read(l,other).includes('christmas-theme.css'));
  }
 }
});

test('seasonal navigation remains available after leaving the theme in all 15 languages',()=>{
 for(const l of locales){
  const base='https://gameshelf.top/'+l;
  for(const path of ['', 'models/', 'games/tinsel-line/', 'games/frog-ferry/', 'same-brief-challenges/', 'page/2/', 'rights/', route]){
   const html=read(l,path);
   const nav=html.match(/<nav class="header-nav"[^>]*>[^]*?<\/nav>/)[0];
   const entries=[...nav.matchAll(/<a class="seasonal-nav" href="([^"]+)"( aria-current="page")?>/g)];
   assert.equal(entries.length,1,l+path);
   assert.equal(new URL(entries[0][1],base+path).href,base+route);
   assert.equal(Boolean(entries[0][2]),path===route);
   if(path===route)assert.equal((nav.match(/aria-current=/g)||[]).length,1);
   if(l==='zh/')assert.ok(nav.includes('圣诞游戏'));
  }
 }
});
