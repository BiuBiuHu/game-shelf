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
  assert.equal(items.length,17);
  for(const {url} of items){
   const slug=url.split('/').at(-2);
   const game=JSON.parse(readFileSync('games/'+slug+'.json','utf8'));
   assert.ok(game.preview_source);
   assert.ok(existsSync('_site/previews/'+slug+'.webp'));
   assert.ok(page.includes('previews/'+slug+'.webp'));
   assert.ok(page.includes(game.url));
   assert.ok(page.includes(game.evidence_url));
   assert.ok(read(l,'games/'+slug+'/').includes('data-seasonal-collection href="../../'+route+'"'));
  }
  assert.ok(page.includes('property="og:image"'));
  assert.ok(!page.includes('{{HEADING}}'));
 }
});
