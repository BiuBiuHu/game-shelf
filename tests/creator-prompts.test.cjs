const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const vm = require('node:vm');
const records = JSON.parse(readFileSync('creator_prompts.json','utf8'));
const locales = ['', 'zh/', 'zh-hant/', 'es/', 'pt/', 'fr/', 'de/', 'ja/', 'ko/', 'ar/', 'hi/', 'id/', 'ru/', 'it/', 'tr/'];
const escape = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#x27;');
test('all verified creator prompts are static, escaped and attributed on every locale', () => {
  for (const [slug,prompt] of Object.entries(records)) {
    for(const locale of locales) {
      const page = readFileSync('_site/'+locale+'games/'+slug+'/index.html','utf8');
      assert.ok(page.includes('data-prompt-kind="'+prompt.kind+'"'), locale+slug);
      assert.ok(page.includes('data-prompt-text>'+escape(prompt.text)+'</pre>'), locale+slug);
      assert.ok(page.includes('href="'+escape(prompt.source)+'"'), locale+slug);
      assert.ok(page.includes('data-copy-prompt'), locale+slug);
      if(prompt.license) assert.ok(page.includes(escape(prompt.license)));
    }
  }
  assert.doesNotMatch(readFileSync('_site/zh/games/cloudtail/index.html','utf8'), /data-prompt-kind/);
  assert.match(readFileSync('_site/zh/games/last-rewind-video/index.html','utf8'), /非逐字原文/);
  assert.match(readFileSync('_site/zh/games/yarn-planet/index.html','utf8'), /复用模板/);
  assert.match(readFileSync('_site/zh/games/times-table/index.html','utf8'), /短句引用/);
});
test('one-click prompt copy sends the displayed text and shows localized status', async () => {
  const source = readFileSync('assets/i18n.js','utf8').split('// Copy only the visible')[1].split('\n').slice(1).join('\n');
  const content = {textContent:'A test prompt\nNo HTML interpretation.'};
  const status = {textContent:''};
  const panel = {querySelector:(s)=>s==='[data-prompt-text]'?content:status};
  let copied,callback;
  const button = {hidden:true,dataset:{done:'已复制',failure:'手动复制'},closest:()=>panel,addEventListener:(event,fn)=>callback=fn};
  vm.runInNewContext(source,{document:{querySelectorAll:()=>[button]},navigator:{clipboard:{writeText:async(s)=>copied=s}}});
  assert.equal(button.hidden,false);
  await callback();
  assert.equal(copied,content.textContent);
  assert.equal(status.textContent,'已复制');
});

test('Meta model is discoverable with a verified release source, without displacing newer models', () => {
  const home = readFileSync('_site/zh/index.html','utf8');
  assert.ok(home.includes('data-value="muse-glimmer-1-5"'));
  assert.match(home,/data-value="muse-glimmer-1-5"[^>]*data-model-provider="Meta"/);
  const topic = readFileSync('_site/zh/muse-glimmer-1-5-games/index.html','utf8');
  assert.ok(topic.includes('https://research.meta.ai/blog/muse-glimmer-1-5'));
  assert.ok(topic.includes('ramen-rush-muse'));
  const round = readFileSync('_site/zh/ramen-rush-model-comparison/index.html','utf8');
  assert.equal((round.match(/data-challenge-play/g)||[]).length,5);
});
