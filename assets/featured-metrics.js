(() => {
  "use strict";
  const endpoint = document.currentScript?.dataset.endpoint;
  if (!endpoint) return;
  const lang = document.documentElement.lang;
  const viewport = () => matchMedia("(max-width: 700px)").matches ? "narrow" : "wide";
  const pickAttr = "gs_pick";
  const validTag = (tag) => typeof tag === "string" && /^[a-z][a-z0-9-]{0,59}$/.test(tag);
  const send = (name, game, sourceLang, slot, screen) => {
    if (!validTag(game)) return;
    try {
      void fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=UTF-8" },
        body: JSON.stringify({ name, game, lang: sourceLang, slot, screen }),
        credentials: "omit", mode: "cors", keepalive: true, referrerPolicy: "no-referrer",
      }).catch(() => {});
    } catch { /* Metrics must never interrupt navigation. */ }
  };
  const cards = [...document.querySelectorAll("[data-feature-pick]")];
  if (cards.length) {
    const seen = new WeakMap();
    const count = (el) => {
      if (!seen.has(el)) {
        const screen = viewport();
        seen.set(el, screen);
        send("featured_impression", el.dataset.featurePick, lang, Number(el.dataset.featureSlot), screen);
      }
      return seen.get(el);
    };
    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver(entries => {
        if (document.visibilityState === "hidden") return;
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.5) {
            count(entry.target);
            observer.unobserve(entry.target);
          }
        }
      }, { threshold: 0.5 });
      for (const a of cards) observer.observe(a);
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState !== "visible") return;
        for (const a of cards) if (!seen.has(a)) {
          observer.unobserve(a);
          observer.observe(a);
        }
      });
    }
    for (const a of cards) {
      const onActivate = (event) => {
        if (!event.isTrusted || event.defaultPrevented ||
            (event.type === "click" ? event.button !== 0 : event.button !== 1)) return;
        const url = new URL(a.href);
        if (url.origin !== location.origin) return;
        url.searchParams.set(pickAttr, [lang, a.dataset.featureSlot, count(a)].join("."));
        a.href = url.href;
      };
      a.addEventListener("click", onActivate);
      a.addEventListener("auxclick", onActivate);
    }
    return;
  }
  const attr = new URL(location.href).searchParams.get(pickAttr) || "";
  const match = /^([A-Za-z-]{2,12})\.([1-3])\.(narrow|wide)$/.exec(attr);
  if (!match) return;
  // Selectors are from static markup; appending a copied tracking URL alone is not attribution.
  let origin;
  try { origin = new URL(document.referrer); } catch { return; }
  if (origin.origin !== location.origin) return;
  const expectedHome = match[1] === "en" ? "/" :
    match[1] === "zh-Hans" ? "/zh/" : `/${match[1].toLowerCase()}/`;
  if (origin.pathname !== expectedHome) return;
  let sent = false;
  for (const a of document.querySelectorAll("a[data-original-play]")) {
    const record = (event) => {
      if (sent || !event.isTrusted || event.defaultPrevented ||
          (event.type === "click" ? event.button !== 0 : event.button !== 1)) return;
      sent = true;
      send("featured_play_click", a.dataset.originalPlay, match[1], Number(match[2]), match[3]);
    };
    a.addEventListener("click", record);
    a.addEventListener("auxclick", record);
  }
})();
