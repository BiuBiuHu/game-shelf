const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const read = p => readFileSync('_site/' + p, 'utf8');
test('recent additions are localized and link directly to same-language details', () => {
  const page = read('zh/index.html');
  assert.match(page, /aria-label="最近上架"/);
  assert.match(page, /href="games\/embervale\/" target="_blank"/);
});
test('Astra topic points to the original prompt without copying it or altering canonical', () => {
  const page = read('es/gpt-6-3-astra-games/index.html');
  assert.match(page, /href="#creator-prompts"/);
  assert.match(page, /Prompts de los creadores/);
  assert.match(page, /https:\/\/github\.com\/StarKnightt\/storm-run\/blob\/master\/PROMPT\.md/);
  assert.match(page, /https:\/\/x\.com\/TokenGremlin\/status\/2131657235101045177/);
  assert.match(page, /rel="canonical" href="https:\/\/gameshelf\.top\/es\/gpt-6-3-astra-games\/"/);
  assert.doesNotMatch(page, /Build a beautiful third-person 3D cycling game/);
  assert.match(read('gemini-4-games/index.html'), /id="creator-prompts"/);
  assert.match(read('gemini-4-games/index.html'), /https:\/\/github\.com\/ololo-dev\/jelly-tilt-gemini-4-neon#readme/);
  assert.doesNotMatch(read('gemini-4-hydrogen-games/index.html'), /id="creator-prompts"/);
});

test('featured creator sources are optional, localized links without media auto-loading', () => {
  const light = read('zh/games/aurelia-isle-of-light/index.html');
  assert.match(light, /https:\/\/ammosu\.github\.io\/aurelia-isle-of-light\/" target="_blank"/);
  assert.match(light, /docs\/PROMPT\.md" target="_blank" rel="external noopener noreferrer">看原始提示词/);
  assert.match(light, /previews\/aurelia-isle-of-light\.webp/);
  const garden = read('es/games/youyuan/index.html');
  assert.match(garden, /https:\/\/justaboringname\.github\.io\/youyuan\/preview\.html" target="_blank" rel="external noopener noreferrer">Ver el vídeo del juego/);
  assert.match(garden, /previews\/youyuan\.webp/);
  assert.doesNotMatch(garden, /Leer el prompt original|<iframe|<video|autoplay/);
  assert.doesNotMatch(read('games/embervale/index.html'), /id="creator-resources"/);
  assert.match(read('gpt-6-3-astra-games/index.html'), /games\/aurelia-isle-of-light\//);
  assert.match(read('index.html'), /games\/youyuan\//);
});

test('detail screenshots retain gameplay framing and keep the catalog lightweight', () => {
  const wickfall = read('zh/games/wickfall/index.html');
  assert.match(wickfall, /detail-shot-pixel"><img src="\.\.\/\.\.\/\.\.\/previews\/detail\/wickfall\.webp" width="640" height="360"/);
  for (const slug of ['youyuan','aurelia-isle-of-light']) {
    const detail = read('es/games/'+slug+'/index.html');
    assert.ok(detail.includes('previews/'+slug+'.webp 480w'));
    assert.ok(detail.includes('previews/detail/'+slug+'.webp 1280w'));
    assert.match(detail, /width="1280" height="720"/);
  }
  const home = read('zh/index.html');
  assert.doesNotMatch(home, /previews\/detail\//);
  assert.match(home, /previews\/wickfall\.webp/);
  assert.match(read('style.css'), /\.detail-shot img\{[^}]*object-fit:contain/);
});

test('Russian Astra landing has playable device guidance and stable canonical', () => {
  const page = read('ru/gpt-6-3-astra-games/index.html');
  assert.match(page, /Игры GPT-6\.3 Astra: играть онлайн в браузере/);
  assert.match(page, /Во что сыграть на телефоне или компьютере\?/);
  assert.match(page, /Поддержка сенсорного управления не гарантирует одинаковую производительность/);
  for (const slug of ['the-bell-pond','flinch','metro-paris','slopwater']) {
    assert.ok(page.includes('href="../games/'+slug+'/"'));
  }
  assert.ok(page.includes('rel="canonical" href="https://gameshelf.top/ru/gpt-6-3-astra-games/"'));
  assert.ok(page.includes('hreflang="en"'));
});

test('Opus 5.6 model topic discovers all verified prompt records and links to their detail panel', () => {
  const { readdirSync } = require('node:fs');
  const records = JSON.parse(readFileSync('creator_prompts.json','utf8'));
  const games = readdirSync('games').filter(p=>p.endsWith('.json')).map(p=>JSON.parse(readFileSync('games/'+p,'utf8')));
  const picks = games.filter(g=>(g.models||[]).includes('claude-opus-5-6') && (g.prompt_url || records[g.slug]));
  assert.ok(picks.some(g=>records[g.slug]&&!g.prompt_url));
  for (const locale of ['', 'zh/', 'zh-hant/', 'es/', 'pt/', 'fr/', 'de/', 'ja/', 'ko/', 'ar/', 'hi/', 'id/', 'ru/', 'it/', 'tr/']) {
    const page=read(locale+'claude-opus-5-6-games/index.html');
    const section=page.match(/<section id="creator-prompts"[^>]*>[\s\S]*?<\/section>/)[0];
    assert.equal((section.match(/<li>/g)||[]).length,picks.length,locale);
    assert.ok(section.includes('<small>('+picks.length+')</small>'));
    assert.match(page,new RegExp('href="#creator-prompts"[^>]*>[^<]*\\('+picks.length+'\\)'));
    for(const game of picks) {
      const anchor=records[game.slug]?'#creation-prompt':'';
      assert.ok(section.includes('href="../games/'+game.slug+'/'+anchor+'"'),locale+game.slug);
      if(records[game.slug]) assert.match(read(locale+'games/'+game.slug+'/index.html'),/id="creation-prompt"/);
      if(game.prompt_url) assert.ok(section.includes(game.prompt_url.replaceAll('&','&amp;')));
    }
    assert.ok(page.includes('rel="canonical" href="https://gameshelf.top/'+locale+'claude-opus-5-6-games/"'));
  }
});
