const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

test("filter intersection, empty result, reset and URL restore", () => {
  function select(name, values) {
    return { name, options: ["", ...values].map(value => ({value})),
      addEventListener(_, callback) { this.change = callback; },
      focus() { this.focused = true; } };
  }
  const genre = select("genre", ["racing", "puzzle", "exploration"]);
  const model = select("model", ["gpt-6-3-astra", "claude-opus-5-5", "unknown"]);
  const reset = { addEventListener(_, action) { this.click = action; } };
  const empty = {}, count = {};
  const map = {'[name="genre"]':genre, '[name="model"]':model, "[data-reset]":reset, "[data-count]":count};
  const filters = { querySelector: key => map[key] };
  const cards = [
    {dataset:{genre:"racing",models:"gpt-6-3-astra"}},
    {dataset:{genre:"racing",models:"claude-opus-5-5"}},
    {dataset:{genre:"exploration",models:"gpt-6-3-astra claude-opus-5-5"}},
    {dataset:{genre:"puzzle",models:"unknown"}}
  ];
  const document = {querySelector: key => key === "[data-filters]" ? filters : empty, querySelectorAll: () => cards};
  const window = {location: {href:"https://example.test/?model=gpt-6-3-astra&genre=racing&keep=1#games"},
    history: {replaceState(_, _name, url) {window.location.href = url.href;}}, addEventListener(key, fn) {this[key] = fn;}};
  vm.runInNewContext(fs.readFileSync("assets/catalog.js","utf8"), {document,window,URL});
  assert.deepEqual(cards.map(x=>x.hidden),[false,true,true,true]);
  assert.equal(filters.hidden, false);
  genre.value = "puzzle"; genre.change();
  assert.equal(count.textContent, "0");
  assert.equal(empty.hidden, false);
  assert.match(window.location.href, /genre=puzzle/);
  model.value = "unknown"; model.change();
  assert.deepEqual(cards.map(x=>x.hidden),[true,true,true,false]);
  reset.click();
  assert.equal(count.textContent, "4");
  assert.equal(window.location.href, "https://example.test/?keep=1#games");
  assert.equal(genre.focused, true);
  window.location.href = "https://example.test/?model=claude-opus-5-5&genre=invalid";
  window.popstate();
  assert.equal(genre.value, "");
  assert.deepEqual(cards.map(x=>x.hidden),[true,false,false,true]);
});
