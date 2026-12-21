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
