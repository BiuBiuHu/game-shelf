(() => {
  "use strict";
  const $ = name => document.querySelector(`[data-${name}]`);
  const filters = $("filters");
  if (!filters) return;
  const names = ["genre", "model", "device"];
  const groups = Object.fromEntries(names.map(name => [
    name, [...filters.querySelectorAll(`[data-facet="${name}"] [data-value]`)]
  ]));
  const modelOrder = $("model-order");
  if (modelOrder) {
    const modelGroup = filters.querySelector('[data-facet="model"]');
    const controls = [...modelOrder.querySelectorAll("[data-order]")];
    const original = groups.model;
    const divider = name => {
      const label = document.createElement("span");
      label.className = "model-provider-heading";
      label.textContent = name;
      return label;
    };
    const providers = new Map();
    for (const chip of original) {
      const name = chip.dataset.modelProvider;
      if (!name) continue;
      if (!providers.has(name)) providers.set(name, []);
      providers.get(name).push(chip);
    }
    const byProvider = [
      ...original.filter(chip => !chip.dataset.value),
      ...[...providers.keys()].sort().flatMap(name => [divider(name), ...providers.get(name)]),
      ...original.filter(chip => chip.dataset.value && !chip.dataset.modelProvider)
    ];
    for (const choice of controls) {
      choice.addEventListener("click", () => {
        for (const other of controls) other.setAttribute("aria-pressed", String(other === choice));
        modelGroup.replaceChildren(...(choice.dataset.order === "provider" ? byProvider : original));
      });
    }
  }
  const summary = $("summary");
  const reset = summary.querySelector("[data-reset]");
  const count = summary.querySelector("[data-count]");
  const empty = $("empty");
  const search = $("search");
  const recent = $("catalog-recent");
  const picks = $("editor-picks");
  const toggle = $("panel-toggle");
  const badge = $("active-count");
  const normalize = value => value.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase();
  const grid = $("catalog-grid");
  const pager = $("catalog-pager");
  const reserve = $("catalog-reserve");
  const regular = [...document.querySelectorAll("[data-game-card]")];
  const archive = reserve ? [...reserve.content.querySelectorAll("[data-game-card]")] : [];
  const initialPage = Number(grid?.dataset.page) || 1;
  const size = Number(grid?.dataset.pageSize) || regular.length;
  const home = pager ? new URL(grid.dataset.home,window.location.href) : null;
  const pageLinks = pager ? [...pager.querySelectorAll("[data-catalog-page]")] : [];
  const prev = pager?.querySelector('[data-page-step="prev"]');
  const nextPage = pager?.querySelector('[data-page-step="next"]');
  let page = initialPage;
  const cards = regular.concat(archive).sort((a,b) => Number(a.dataset.catalogIndex || 0)-Number(b.dataset.catalogIndex || 0)).map(card => ({
    card, genre: card.dataset.genre, models: card.dataset.models.split(" "), devices: card.dataset.devices.split(" "),
    haystack: normalize(card.textContent + " " + (card.dataset.originalTitle || "") + " " + card.dataset.creator + " " + card.dataset.gameCard.replaceAll("-", " "))
  }));
  const active = { genre: "", model: "", device: "" };

  function apply(updateUrl) {
    const term = search.value.trim().slice(0,100);
    const words = normalize(term).split(/\s+/).filter(Boolean);
    const matches = entry => (!active.genre || entry.genre === active.genre)
        && (!active.model || entry.models.includes(active.model))
        && (!active.device || entry.devices.includes(active.device))
        && words.every(word => entry.haystack.includes(word));
    let shown;
    if (pager) {
      const filtered = cards.filter(matches);
      shown = filtered.length;
      const maxPage = Math.max(1,Math.ceil(shown/size));
      page = Math.min(page,maxPage);
      const selected = filtered.slice((page-1)*size,page*size).map(entry => entry.card);
      if (selected.length !== grid.children.length || selected.some((node,i)=>grid.children[i]!==node)) {
        grid.replaceChildren(...selected);
      }
      const href = n => {
        const url = new URL(n === 1 ? "./" : `page/${n}/`,home);
        const current = new URL(window.location.href);
        url.search = current.search;
        url.searchParams.delete("p");
        for (const name of names) {
          if (active[name]) url.searchParams.set(name,active[name]);
          else url.searchParams.delete(name);
        }
        if (term) url.searchParams.set("q",term);
        else url.searchParams.delete("q");
        url.hash = "games";
        return url.href;
      };
      pager.hidden = maxPage < 2;
      pageLinks.forEach((link,i)=>{
        link.hidden = i >= maxPage;
        link.href = href(i+1);
        if (i+1===page) link.setAttribute("aria-current","page");
        else link.removeAttribute("aria-current");
      });
      prev.hidden = page===1;
      prev.href = href(Math.max(1,page-1));
      nextPage.hidden = page>=maxPage;
      nextPage.href = href(Math.min(maxPage,page+1));
    } else {
      shown=0;
      for (const entry of cards) {
        entry.card.hidden = !matches(entry);
        if (!entry.card.hidden) shown++;
      }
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
    if (pager && page!==initialPage) next.searchParams.set("p", String(page));
    else if (pager) next.searchParams.delete("p");
    if (next.href !== window.location.href) window.history.replaceState(null, "", next);
  }
  function readUrl() {
    const params = new URL(window.location.href).searchParams;
    const override = Number(params.get("p"));
    page = Number.isSafeInteger(override)&&override>0 ? override : initialPage;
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
      page=1;
      apply(true);
    });
  }
  reset.addEventListener("click", () => {
    const isOpen = !toggle.getClientRects().length || toggle.getAttribute("aria-expanded") === "true";
    const focus = search.value.trim() ? search : (isOpen ? groups[names.find(name => active[name])]?.[0] : toggle);
    for (const name of names) active[name] = "";
    search.value = "";
    page=1;
    apply(true);
    (focus || search).focus();
  });
  search.addEventListener("input", event => {
    if (!event.isComposing) { page=1; apply(true); }
  });
  search.addEventListener("compositionend", () => { page=1; apply(true); });
  toggle.addEventListener("click", () => {
    const expanded = toggle.getAttribute("aria-expanded") === "true";
    toggle.setAttribute("aria-expanded", String(!expanded));
  });
  window.addEventListener("popstate", readUrl);
  readUrl();
  toggle.disabled = filters.disabled = search.disabled = false;
})();
