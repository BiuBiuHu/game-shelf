(() => {
  "use strict";
  const $ = name => document.querySelector(`[data-${name}]`);
  const filters = $("filters");
  if (!filters) return;
  const names = ["genre", "model", "device"];
  const groups = Object.fromEntries(names.map(name => [
    name, [...filters.querySelectorAll(`[data-facet="${name}"] [data-value]`)]
  ]));
  const summary = $("summary");
  const reset = summary.querySelector("[data-reset]");
  const count = summary.querySelector("[data-count]");
  const empty = $("empty");
  const search = $("search");
  const recent = $("catalog-recent");
  const picks = $("editor-picks");
  const panel = $("panel");
  const badge = $("active-count");
  const sidebar = $("sidebar");
  const searchWrap = $("search-wrap");
  const normalize = value => value.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase();
  const cards = [...document.querySelectorAll("[data-game-card]")].map(card => ({
    card, genre: card.dataset.genre, models: card.dataset.models.split(" "), devices: card.dataset.devices.split(" "),
    haystack: normalize(card.textContent + " " + card.dataset.creator + " " + card.dataset.gameCard.replaceAll("-", " "))
  }));
  const active = { genre: "", model: "", device: "" };

  function apply(updateUrl) {
    const term = search.value.trim().slice(0,100);
    const words = normalize(term).split(/\s+/).filter(Boolean);
    let shown = 0;
    for (const entry of cards) {
      const matches = (!active.genre || entry.genre === active.genre)
        && (!active.model || entry.models.includes(active.model))
        && (!active.device || entry.devices.includes(active.device))
        && words.every(word => entry.haystack.includes(word));
      entry.card.hidden = !matches;
      if (matches) shown++;
    }
    for (const name of names) {
      for (const chip of groups[name]) chip.setAttribute("aria-pressed", String(chip.dataset.value === active[name]));
    }
    const facetCount = names.filter(name => active[name]).length;
    count.textContent = String(shown);
    badge.textContent = String(facetCount);
    badge.hidden = facetCount === 0;
    empty.hidden = shown > 0;
    reset.hidden = !((facetCount > 0) || term);
    recent.hidden = Boolean(facetCount || term);
    if (picks) picks.hidden = recent.hidden;
    if (!updateUrl) return;
    const next = new URL(window.location.href);
    for (const name of names) {
      if (active[name]) next.searchParams.set(name, active[name]);
      else next.searchParams.delete(name);
    }
    if (term) next.searchParams.set("q", term);
    else next.searchParams.delete("q");
    if (next.href !== window.location.href) window.history.replaceState(null, "", next);
  }
  function readUrl() {
    const params = new URL(window.location.href).searchParams;
    for (const name of names) {
      const value = params.get(name);
      active[name] = groups[name].some(chip => chip.dataset.value === value) ? value : "";
    }
    search.value = (params.get("q") || "").slice(0,100);
    apply(false);
  }
  for (const name of names) {
    for (const chip of groups[name]) chip.addEventListener("click", () => {
      active[name] = chip.dataset.value;
      apply(true);
    });
  }
  reset.addEventListener("click", () => {
    const focus = search.value.trim() ? search : (panel.open ? groups[names.find(name => active[name])]?.[0] : panel.querySelector("summary"));
    for (const name of names) active[name] = "";
    search.value = "";
    apply(true);
    (focus || search).focus();
  });
  search.addEventListener("input", event => {
    if (!event.isComposing) apply(true);
  });
  search.addEventListener("compositionend", () => apply(true));
  const desktop = window.matchMedia("(min-width: 960px)");
  const resizePanel = () => { panel.open = desktop.matches; };
  desktop.addEventListener("change", resizePanel);
  resizePanel();
  window.addEventListener("popstate", readUrl);
  readUrl();
  sidebar.hidden = filters.hidden = summary.hidden = searchWrap.hidden = false;
})();
