(() => {
  "use strict";
  const filters = document.querySelector("[data-filters]");
  if (!filters) return;
  const genre = filters.querySelector('[name="genre"]');
  const model = filters.querySelector('[name="model"]');
  const reset = filters.querySelector("[data-reset]");
  const count = filters.querySelector("[data-count]");
  const empty = document.querySelector("[data-empty]");
  const cards = [...document.querySelectorAll("[data-game-card]")].map(card => ({
    card, genre: card.dataset.genre, models: card.dataset.models.split(" ")
  }));

  function allowed(select, value) {
    return value && [...select.options].some(option => option.value === value) ? value : "";
  }
  function apply(updateUrl) {
    let shown = 0;
    for (const entry of cards) {
      const matches = (!genre.value || entry.genre === genre.value) && (!model.value || entry.models.includes(model.value));
      entry.card.hidden = !matches;
      if (matches) shown++;
    }
    count.textContent = String(shown);
    empty.hidden = shown > 0;
    reset.hidden = !(genre.value || model.value);
    if (updateUrl) {
      const next = new URL(window.location.href);
      for (const select of [genre, model]) {
        if (select.value) next.searchParams.set(select.name, select.value);
        else next.searchParams.delete(select.name);
      }
      window.history.replaceState(null, "", next);
    }
  }
  function readUrl() {
    const params = new URL(window.location.href).searchParams;
    genre.value = allowed(genre, params.get("genre"));
    model.value = allowed(model, params.get("model"));
    apply(false);
  }
  genre.addEventListener("change", () => apply(true));
  model.addEventListener("change", () => apply(true));
  reset.addEventListener("click", () => {
    genre.value = model.value = "";
    apply(true);
    genre.focus();
  });
  window.addEventListener("popstate", readUrl);
  readUrl();
  filters.hidden = false;
})();
