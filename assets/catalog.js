(() => {
  "use strict";
  const filters = document.querySelector("[data-filters]");
  if (!filters) return;
  const groups = Object.fromEntries(["genre", "model"].map(name => [
    name, [...filters.querySelectorAll(`[data-facet="${name}"] [data-value]`)]
  ]));
  const summary = document.querySelector("[data-summary]");
  const reset = summary.querySelector("[data-reset]");
  const count = summary.querySelector("[data-count]");
  const empty = document.querySelector("[data-empty]");
  const cards = [...document.querySelectorAll("[data-game-card]")].map(card => ({
    card, genre: card.dataset.genre, models: card.dataset.models.split(" ")
  }));
  const active = { genre: "", model: "" };
  const names = Object.keys(groups);

  function apply(updateUrl) {
    let shown = 0;
    for (const entry of cards) {
      const matches = (!active.genre || entry.genre === active.genre) && (!active.model || entry.models.includes(active.model));
      entry.card.hidden = !matches;
      if (matches) shown++;
    }
    for (const name of names) {
      for (const chip of groups[name]) chip.setAttribute("aria-pressed", String(chip.dataset.value === active[name]));
    }
    count.textContent = String(shown);
    empty.hidden = shown > 0;
    reset.hidden = !(active.genre || active.model);
    if (updateUrl) {
      const next = new URL(window.location.href);
      for (const name of names) {
        if (active[name]) next.searchParams.set(name, active[name]);
        else next.searchParams.delete(name);
      }
      window.history.replaceState(null, "", next);
    }
  }
  function readUrl() {
    const params = new URL(window.location.href).searchParams;
    for (const name of names) {
      const value = params.get(name);
      active[name] = groups[name].some(chip => chip.dataset.value === value) ? value : "";
    }
    apply(false);
  }
  for (const name of names) {
    for (const chip of groups[name]) chip.addEventListener("click", () => {
      active[name] = chip.dataset.value;
      apply(true);
    });
  }
  reset.addEventListener("click", () => {
    active.genre = active.model = "";
    apply(true);
    groups.genre[0]?.focus();
  });
  window.addEventListener("popstate", readUrl);
  readUrl();
  filters.hidden = false;
  summary.hidden = false;
})();
