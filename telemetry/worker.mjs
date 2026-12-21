const ORIGIN = "https://gameshelf.top";
const ALLOWED = new Set(["en", "zh-Hans", "zh-Hant", "es", "pt", "fr", "de", "ja", "ko", "ar", "hi", "id", "ru", "it", "tr"]);
const EVENTS = new Set(["featured_impression", "featured_play_click"]);
const MAX_BODY = 512;

function reply(status, includeCors) {
  return new Response(null, { status, headers: {
    "Cache-Control": "no-store",
    ...(includeCors ? { "Access-Control-Allow-Origin": ORIGIN, Vary: "Origin" } : {}),
  } });
}

async function smallBody(request) {
  if (Number(request.headers.get("content-length") || 0) > MAX_BODY || !request.body) return null;
  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let size = 0, result = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return result + decoder.decode();
      size += value.byteLength;
      if (size > MAX_BODY) { await reader.cancel(); return null; }
      result += decoder.decode(value, { stream: true });
    }
  } catch { return null; }
}

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname !== "/featured-event") return reply(404, false);
    if (request.method !== "POST") return reply(405, false);
    if (request.headers.get("origin") !== ORIGIN) return reply(403, false);
    if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "text/plain") return reply(415, true);
    const raw = await smallBody(request);
    if (raw === null) return reply(400, true);
    let fields;
    try { fields = JSON.parse(raw); } catch { return reply(400, true); }
    if (!fields || Object.getPrototypeOf(fields) !== Object.prototype || Object.keys(fields).length !== 5) return reply(400, true);
    const { name, game, lang, slot, screen } = fields;
    if (!EVENTS.has(name) || typeof game !== "string" || !/^[a-z][a-z0-9-]{0,59}$/.test(game) ||
        !ALLOWED.has(lang) || ![1, 2, 3].includes(slot) || !["narrow", "wide"].includes(screen)) return reply(400, true);
    // Store only enumerated event metadata; no IP, UA, session identifier or cookie.
    env.FEATURED.writeDataPoint({ indexes: [game], blobs: [name, game, lang, screen], doubles: [slot] });
    return reply(204, true);
  },
};
