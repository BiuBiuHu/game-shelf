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
  assert.doesNotMatch(read('gemini-4-games/index.html'), /id="creator-prompts"/);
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
