const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

test('a verified new-model game leads the home deck before local picks', () => {
  const source = fs.readFileSync('editor_picks.py', 'utf8');
  const launch = source.match(/^LAUNCH_PICK = "([a-z0-9-]+)"$/m)?.[1];
  if (!launch) return;
  for (const path of ['index.html', 'zh/index.html', 'es/index.html']) {
    const html = fs.readFileSync('_site/' + path, 'utf8');
    const section = html.match(/<section[^>]+data-editor-picks>[\s\S]*?<\/section>/)?.[0];
    assert.ok(section, path);
    const cards = Array.from(section.matchAll(/<a class="deck-tile([^"]*)" data-feature-pick="([^"]+)" data-feature-slot="(\d+)"/g));
    assert.ok(cards.length);
    const featured = cards.find(card => card[2] === launch);
    if (!featured) continue; // Missing or ineligible art must not displace the fallback.
    assert.equal(cards[0][2], launch, path);
    assert.equal(cards[0][3], '1', path);
    assert.match(cards[0][1], /deck-lead/, path);
    assert.equal(new Set(cards.map(card => card[2])).size, cards.length);
    if (path.startsWith('es/') && launch !== 'uno-serra-do-sol') {
      assert.equal(cards[1][2], 'uno-serra-do-sol');
    }
  }
});
