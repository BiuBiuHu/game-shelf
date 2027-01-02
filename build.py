"""Validate catalog entries and generate GitHub Pages-ready static HTML."""
import argparse
from html import escape
from hashlib import sha256
import json
from pathlib import Path
import re
import shutil
from urllib.parse import urlsplit
from model_filter import ORDER_LABELS, VENDORS, newest_models
from holiday_topics import ROUTE as HOLIDAY_ROUTE, COPY as HOLIDAY_COPY, holiday_entries, holiday_home_link
from model_topics import add_topics, model_route, challenge_links, localized_challenge_link
from localization import CONTROL, LOCALES, MESSAGES, TEXT, RIGHTS_TEXT, apply_static, meta
from game_translations import DESCRIPTIONS
from game_titles import display_title
from discovery import newest
from same_brief_rounds import validate_launch_sources
from creator_resources import creator_resources
from prompt_panel import validate_prompts
from catalog_copy import COPY as CATALOG_COPY
from share_copy import HOME_SHARE, game_share_description
from social_cards import GENERIC, collection_social, game_image, render_social_cards, social_meta
from pagination import PAGE_SIZE, page_label, page_route, pagination
from editor_picks import editor_picks
from site_header import REPOSITORY, site_header
from quick_art import quick_bg, responsive_preview, CATALOG_SIZES, has_gameplay_preview, preview_variant
from racing_comparison import RACE_COPY, RACE_LABEL, ROUTE as RACE_ROUTE


HERE = Path(__file__).resolve().parent
BASE = "https://gameshelf.top/"
# This is a public beacon site identifier, not a Cloudflare API credential.
WEB_ANALYTICS = (
    '<script type="module" src="https://static.cloudflareinsights.com/beacon.min.js" '
    """data-cf-beacon='{"token":"d1a7111c22454660acf62279c9e83248","spa":false}'></script>"""
)

REQUIRED = {"slug", "title", "description", "url", "creator", "tags", "genre"}
OPTIONAL = {"creator_url", "mobile_url", "subtitle", "language_note", "controls", "guide_url", "models", "evidence_url", "preview_source", "devices", "creator_github", "coding_agent", "video_url", "prompt_url", "preview_kind", "launch_variant", "device_verification", "search_description", "preview_alt"}

GENRES = {"platformer": "Platformer", "exploration": "Exploration", "racing": "Racing",
          "shooter": "Shooter", "puzzle": "Puzzle", "strategy": "Strategy", "simulation": "Simulation", "other": "Other"}
MODELS = {"grok-5": "Grok 5 (Beta)", "ling-3-3-flash": "Ling-3.3-Flash", "kimi-k3-2-flash": "Kimi K3.2 Flash", "mistral-5-flash": "Mistral 5 Flash (Preview)", "mistral-5-nano": "Mistral 5 Nano (Preview)", "hunyuan-hy4-1-flash": "Tencent Hunyuan HY4.1 Flash", "qwen4-35b-a3b": "Qwen4-35B-A3B", "gpt-6-3-astra": "GPT-6.3 Astra", "gpt-6": "GPT-6", "gpt-6-astra": "GPT-6 Astra", "gpt-6-2-astra": "GPT-6.2 Astra", "claude-opus-5-6": "Claude Opus 5.6", "claude-haiku-5-5": "Claude Haiku 5.5", "claude-opus-5-5": "Claude Opus 5.5", "claude-opus-5": "Claude Opus 5", "minimax-m4": "MiniMax M4", "minimax-m3-1-flash": "MiniMax M3.1 Flash", "claude-sonnet-5-6": "Claude Sonnet 5.6", "claude-sonnet-5-5": "Claude Sonnet 5.5",
          "gemini-helium": "Gemini Helium", "muse-glimmer-1-5": "Muse Glimmer 1.5", "gemini-4-argon": "Gemini 4 Argon", "gemini-4-neon": "Gemini 4 Neon", "gemini-4-carbon": "Gemini 4 Carbon", "gemini-4-hydrogen": "Gemini 4 Hydrogen", "deepseek-v4-1-flash-1214": "DeepSeek V4.1 Flash (1214)", "kimi-k3": "Kimi K3", "kimi-k3-1-pro": "Kimi K3.1 Pro",
          "claude-fable-5-2": "Claude Fable 5.2", "claude-opus-4-8": "Claude Opus 4.8", "claude-opus-4-6": "Claude Opus 4.6"}
ICONS = {"platformer": "✦", "exploration": "◇", "racing": "»", "shooter": "⌾", "puzzle": "▦", "strategy": "♟", "simulation": "◉", "other": "◆"}

def verify_url(value):
    if not isinstance(value, str) or len(value) > 1200 or re.search(r"[\s\\\x00-\x1f\x7f]", value):
        raise ValueError("Expected an HTTPS URL")
    url = urlsplit(value)
    if url.scheme != "https" or not url.hostname or url.username or url.password:
        raise ValueError("Expected an HTTPS URL without credentials")

def verify_text(value, limit):
    if not isinstance(value, str) or not value.strip() or len(value) > limit:
        raise ValueError(f"Expected nonempty text up to {limit} characters")

def verify(entry, filename):
    if not isinstance(entry, dict) or not REQUIRED <= entry.keys() or entry.keys() - REQUIRED - OPTIONAL:
        raise ValueError("Missing required fields or unknown fields")
    if not isinstance(entry["slug"], str) or not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", entry["slug"]) or entry["slug"] != filename or len(filename) > 60:
        raise ValueError("Slug must match JSON filename and contain lowercase letters, digits and single hyphens only")
    for key in ("url", "creator_url", "guide_url", "evidence_url", "preview_source", "mobile_url", "video_url", "prompt_url"):
        if key in entry:
            verify_url(entry[key])
    for key, limit in {"title": 80, "description": 280, "creator": 80, "subtitle": 100, "language_note": 180, "coding_agent": 60, "launch_variant": 36}.items():
        if key in entry:
            verify_text(entry[key], limit)
    # Optional editorial overrides: only the selected locales and the detail page.
    for key, limit in (("search_description", 160), ("preview_alt", 180)):
        if key in entry:
            localized = entry[key]
            if not isinstance(localized, dict) or not localized or any(lang not in LOCALES for lang in localized):
                raise ValueError(f"{key} must map valid locales to text")
            for value in localized.values():
                verify_text(value, limit)
    if "preview_alt" in entry and not entry.get("preview_source"):
        raise ValueError("Preview alt text requires a local preview")
    handle = entry.get("creator_github")
    if "creator_github" in entry and (not isinstance(handle, str) or not re.fullmatch(r"[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?",handle)):
        raise ValueError("creator_github must be the author's GitHub handle, without @")
    genre = entry["genre"]
    if not isinstance(genre, str) or genre not in GENRES:
        raise ValueError("Use a game genre from GENRES in build.py")
    models = entry.get("models", [])
    if not isinstance(models, list) or len(models) > 6 or any(not isinstance(m, str) or m not in MODELS for m in models) or len(set(models)) != len(models):
        raise ValueError("Use distinct model IDs from MODELS in build.py")
    devices = entry.get("devices", [])
    if not isinstance(devices, list) or any(d not in ("pc", "mobile") for d in devices) or len(set(devices)) != len(devices):
        raise ValueError("Device tags must be pc or mobile, without duplicates")
    if "device_verification" in entry:
        evidence = entry["device_verification"]
        verified = {"verified_browser", "verified_emulated", "verified_physical"}
        if (not isinstance(evidence, dict) or not evidence
                or any(d not in ("pc", "mobile") or status not in verified | {"creator_documented_unverified"}
                       for d, status in evidence.items())):
            raise ValueError("Invalid structured device verification")
        if set(devices) != {d for d, status in evidence.items() if status in verified}:
            raise ValueError("Device tags must match verified devices")
    if "preview_kind" in entry and (entry["preview_kind"] not in ("gameplay", "cover") or not entry.get("preview_source")):
        raise ValueError("preview_kind must be gameplay or cover and requires preview_source")
    if "preview_source" in entry and not (HERE/"assets"/"previews"/f"{filename}.webp").is_file():
        raise ValueError("A preview source requires a local WebP thumbnail")
    if bool(models) != ("evidence_url" in entry):
        raise ValueError("A named model requires a creator disclosure URL; omit both if not disclosed")
    tags = entry["tags"]
    if not isinstance(tags, list) or not 1 <= len(tags) <= 5:
        raise ValueError("Use 1–5 tags")
    for tag in tags:
        verify_text(tag, 32)
    controls = entry.get("controls", [])
    if not isinstance(controls, list) or len(controls) > 8:
        raise ValueError("Controls must be a list of at most eight pairs")
    for pair in controls:
        if not isinstance(pair, list) or len(pair) != 2:
            raise ValueError("Expected a [label, instruction] controls pair")
        verify_text(pair[0], 36)
        verify_text(pair[1], 180)

def render(template, **values):
    return re.sub(r"\{\{([A-Z]+)\}\}", lambda m: values[m[1]], template)

def cover(entry, root, *, eager=False, responsive=False):
    preview = f'{entry["slug"]}.webp'
    devices = entry.get("devices", [])
    if not isinstance(devices, list) or any(d not in ("pc", "mobile") for d in devices) or len(set(devices)) != len(devices):
        raise ValueError("Device tags must be pc or mobile, without duplicates")
    if "preview_source" in entry and (HERE/"assets"/"previews"/preview).is_file():
        loading = "eager" if eager else "lazy"
        opts = responsive_preview(entry["slug"], root, CATALOG_SIZES) if responsive else ""
        priority = ' fetchpriority="low"' if responsive and eager else ""
        return f'<img width="480" height="270" src="{root}previews/{preview}"{opts} alt="" loading="{loading}"{priority} decoding="async">'
    genre = entry["genre"]
    return f'<div class="game-art art-{genre}" aria-hidden="true"><span>{ICONS[genre]}</span></div>'


def translation(entry, key):
    return f' data-i18n="{key}"' if entry["slug"] == "cloudtail" else ""

def tags(entry):
    keys = {"Platformer": "platformer", "Pixel art": "pixel", "Keyboard & touch": "keyboardTouch"}
    return '<div class="tags">' + "".join(f'<span class="tag"{translation(entry, keys[t]) if t in keys else ""}>{escape(t)}</span>' for t in entry["tags"]) + '</div>'

def play(entry):
    variant = f' · <bdi>{escape(entry["launch_variant"])}</bdi>' if entry.get("launch_variant") else ""
    return f'<a class="btn primary" data-original-play="{entry["slug"]}" href="{escape(entry["url"])}" target="_blank" rel="external noopener noreferrer"> <span data-i18n="play">Play on original site</span>{variant}</a>'

def facets(entry):
    genre = entry["genre"]
    models = entry.get("models", [])
    labels = " · ".join(escape(MODELS[m]) for m in models)
    if not labels:
        labels = '<span data-i18n="undisclosed">Not disclosed</span>'
    return (f'<div class="game-facets"><span class="genre-label" data-i18n="genre_{genre}">{GENRES[genre]}</span>'
            f'<span class="model-label">{labels}</span></div>')

def filter_option(value, label, i18n=None, vendor=None):
    pressed = "false" if value else "true"
    trans = f' data-i18n="{i18n}"' if i18n else ""
    trans += f' data-model-provider="{escape(vendor)}"' if vendor else ""
    return f'<button type="button" class="filter-tab" data-value="{value}" aria-pressed="{pressed}"{trans}>{escape(label)}</button>'

def filters(entries, lang):
    genres = set(e["genre"] for e in entries)
    used_models = {m for e in entries for m in e.get("models", [])}
    genre_opts = filter_option("", "All types", "allGenres")
    genre_opts += "".join(filter_option(g,label,f"genre_{g}") for g,label in GENRES.items() if g in genres)
    model_opts = filter_option("", "All models", "allModels")
    model_opts += "".join(filter_option(m, MODELS[m], vendor=VENDORS.get(m.split("-")[0], ""))
                          for m in newest_models(m for m in MODELS if m in used_models))
    labels = ORDER_LABELS[lang]
    model_order = ('<div class="model-order" role="group" aria-labelledby="model-label" data-model-order>'
                   f'<button type="button" data-order="latest" aria-pressed="true">{escape(labels[0])}</button>'
                   f'<button type="button" data-order="provider" aria-pressed="false">{escape(labels[1])}</button></div>')
    if any(not e.get("models") for e in entries):
        model_opts += filter_option("unknown","Not disclosed","undisclosed")
    _, _, device_title, device_any = CATALOG_COPY[lang]
    device_opts = filter_option("", device_any)
    device_opts += filter_option("pc", "PC", "devicePC") + filter_option("mobile", "Mobile", "deviceMobile")
    return (f'<fieldset class="catalog-filters filter-tabs" id="catalog-facets" aria-label="{escape(CATALOG_COPY[lang][0])}" data-filters disabled>'
            f'<div class="filter-row"><span id="device-label">{escape(device_title)}</span>'
            f'<div class="filter-scroll" role="group" aria-labelledby="device-label" data-facet="device">{device_opts}</div></div>'
            f'<div class="filter-row"><span id="genre-label" data-i18n="filterGenre">Game type</span>'
            f'<div class="filter-scroll" role="group" aria-labelledby="genre-label" data-facet="genre">{genre_opts}</div></div>'
            f'<div class="filter-row"><span id="model-label" data-i18n="filterModel">Creation model</span>'
            f'<div>{model_order}<div class="filter-scroll" role="group" aria-labelledby="model-label" data-facet="model">{model_opts}</div></div></div>'
            '</fieldset>')


def device_badge(entry):
    devices = set(entry.get("devices", []))
    name, label = {
      frozenset({"pc", "mobile"}): ("deviceBoth", "PC + Mobile"),
      frozenset({"pc"}): ("devicePC", "PC"),
      frozenset({"mobile"}): ("deviceMobile", "Mobile"),
      frozenset(): ("deviceUnknown", "Support unconfirmed"),
    }[frozenset(devices)]
    return f'<span class="device-badge" data-i18n="{name}">{label}</span>'

def github_credit(entry):
    handle = entry.get("creator_github")
    if not handle:
        return ""
    return (f'<a class="creator-github" href="https://github.com/{handle}" target="_blank" rel="external noopener noreferrer">'
            f'<bdi>@{handle}</bdi><span class="github-credit-mark">GitHub</span></a>')

def card(entry, assets="./", *, eager=False, root="", order=0, lang="en"):
    path = f'{root}games/{entry["slug"]}/'
    models = " ".join(entry.get("models", []) or ["unknown"])
    devices = " ".join(entry.get("devices", []))
    bg = quick_bg(entry["slug"]) if eager and "preview_source" in entry else ""
    summary = DESCRIPTIONS.get(entry["slug"], {}).get(lang, entry["description"])
    return (f'<article class="catalog-card" data-game-card="{entry["slug"]}" data-catalog-index="{order}" data-genre="{entry["genre"]}" data-models="{models}" data-devices="{devices}" data-creator="{escape(entry["creator"])}" data-original-title="{escape(entry["title"])}">'
            f'<a class="card-entry" href="{path}" target="_blank" rel="noopener"><div class="card-image"{bg}>{cover(entry, assets, eager=eager, responsive=True)}{device_badge(entry)}</div>'
            f'<h3>{escape(display_title(entry,lang))}</h3><p class="card-description">{escape(summary)}</p></a>'
            f'<div class="card-meta">{facets(entry)}{github_credit(entry)}</div></article>')


# Native dimensions of source-backed, detail-only screenshot variants.
# Keep pixel art at native resolution rather than selecting a smoothed thumbnail.
PIXEL_ART = {"wickfall"}

def webp_size(file):
    """Return dimensions from the first WebP RIFF chunk without an image dependency."""
    with file.open('rb') as src:
        head = src.read(30)
    if len(head) < 25 or head[:4] != b"RIFF" or head[8:12] != b"WEBP":
        raise ValueError(f"Invalid WebP: {file}")
    kind = head[12:16]
    le = lambda raw: int.from_bytes(raw, "little")
    if kind == b"VP8X" and len(head) >= 30:
        return 1 + le(head[24:27]), 1 + le(head[27:30])
    if kind == b"VP8L" and head[20] == 0x2f:
        bits = le(head[21:25])
        return 1 + (bits & 0x3fff), 1 + ((bits >> 14) & 0x3fff)
    if kind == b"VP8 " and len(head) >= 30 and head[23:26] == b"\x9d\x01\x2a":
        return le(head[26:28]) & 0x3fff, le(head[28:30]) & 0x3fff
    raise ValueError(f"Unsupported or damaged WebP header: {file}")


def detail_cover(entry, root, lang="en"):
    slug = entry["slug"]
    if not entry.get("preview_source"):
        return cover(entry, root, eager=True)
    pixel = slug in PIXEL_ART
    folder = HERE / "assets" / "previews"
    image = f"{slug}.webp"
    small = f"{root}previews/{image}"
    small_width, small_height = webp_size(folder / image)
    url, width, height, sources = small, small_width, small_height, ""
    detail_file = preview_variant(slug, "detail")
    if detail_file is not None:
        large = f"{root}previews/{detail_file.relative_to(folder).as_posix()}"
        width, height = webp_size(detail_file)
        # Do not swap differently framed images or give a misleading srcset width.
        similar = abs(small_width / small_height - width / height) < 0.02
        if pixel or not similar or small_width >= width:
            url = large
        else:
            sources = (f' srcset="{small} {small_width}w, {large} {width}w"'
                       ' sizes="(max-width: 780px) 92vw, (max-width: 1160px) 51vw, 570px"')
    cls = "detail-shot detail-shot-pixel" if pixel else "detail-shot"
    alt = escape(entry.get("preview_alt", {}).get(lang, ""), quote=True)
    return (f'<div class="{cls}"><img src="{url}"{sources} width="{width}" height="{height}"'
            f' alt="{alt}" decoding="async" fetchpriority="high"></div>')


def detail(entry, assets="../../", lang="en", compare_links=(), seasonal=False):
    creator = escape(entry["creator"])
    if "creator_url" in entry:
        creator = f'<a href="{escape(entry["creator_url"])}" target="_blank" rel="external noopener noreferrer">{creator}</a>'
    guide = f' · <a href="{escape(entry["guide_url"])}" target="_blank" rel="external noopener noreferrer"> <span data-i18n="guide">Creator’s guide</span></a>.' if "guide_url" in entry else ""
    preview_source = entry.get("preview_source", "")
    preview_credit = f'<p><a href="{escape(preview_source)}" target="_blank" rel="external noopener noreferrer" data-i18n="imageSource">Screenshot source</a></p>' if preview_source else ""
    disclosure = ""
    coding_agent = entry.get("coding_agent")
    agent_meta = (f'<p class="agent-meta"><span data-i18n="codingAgent">Coding agent</span>: <bdi>{escape(coding_agent)}</bdi></p>' if coding_agent else "")
    if "evidence_url" in entry:
        disclosure = f'<p><a href="{escape(entry["evidence_url"])}" target="_blank" rel="external noopener noreferrer" data-i18n="disclosure">Creator’s model disclosure</a></p>'
    controls = entry.get("controls", [])
    control = CONTROL[lang]
    ctrl = {"Keyboard": ("keyboard", "movement"), "Touch": ("touch", "touchControls")}
    instructions = ('<h2 data-i18n="how">How to play</h2><dl>' + "".join(f'<dt{translation(entry, ctrl[label][0]) if label in ctrl else ""}>{escape(control["labels"].get(label,label))}</dt><dd{translation(entry, ctrl[label][1]) if label in ctrl else ""}>{escape(control["notes"].get(note,note))}</dd>' for label,note in controls) + '</dl>') if controls else ""
    subtitle = f'<p>{escape(entry["subtitle"])}</p>' if "subtitle" in entry and entry["slug"] != "cloudtail" else ""
    if entry.get("mobile_url"):
        touch = f'<a class="btn" data-original-play="{entry["slug"]}" href="{escape(entry["mobile_url"])}" target="_blank" rel="noopener noreferrer"><span data-i18n="deviceMobile">Mobile</span></a>'
    else:
        touch = ""
    note = escape(MESSAGES[lang]["cloudNote"] if entry.get("language_note")=="In-game menus are in Simplified Chinese." else RACE_COPY[lang][2] if entry["slug"].startswith("uno-") else entry.get("language_note", ""))
    model_links = "".join(f'<a class="btn" href="../../{model_route(m)}"><bdi>{escape(MODELS[m])}</bdi></a>' for m in entry.get("models",[]))
    for route, index in compare_links:
        label = localized_challenge_link(route, index, lang)
        model_links += f'<a class="btn" data-game-round href="../../{route}">{escape(label)}</a>'
    if seasonal:
        model_links += f'<a class="btn" data-seasonal-collection href="../../{HOLIDAY_ROUTE}">{escape(HOLIDAY_COPY[lang][0])}</a>'
    linked = f'<div class="detail-model-links">{model_links}</div>' if model_links else ""
    shown_title = display_title(entry, lang)
    original = (f'<p class="original-title"><bdi>{escape(entry["title"])}</bdi></p>'
                if shown_title != entry["title"] else "")
    return (f'<article><div class="feature">{detail_cover(entry, assets, lang)}<div class="copy"><p class="eyebrow"> <span data-i18n="pick">Game Shelf pick</span></p>'
            f'<h1 class="game-title" data-game-title>{escape(shown_title)}</h1>{original}{subtitle}<p>{escape(entry["description"])}</p>{facets(entry)}<div class="detail-device">{device_badge(entry)}</div>{tags(entry)}{linked}'
            f'<div class="actions">{play(entry)}{touch}<button class="btn" type="button" data-share hidden> <span data-i18n="copy">Copy game link</span></button></div>'
            f'<p role="status" class="status"></p><p class="note"><span data-i18n="opens">Opens the creator’s game.</span> <span{translation(entry, "cloudNote")}>{note}</span></p></div></div>'
            f'{creator_resources(entry, lang)}<section class="info">{instructions}<p><span data-i18n="creator">Created by</span> <bdi>{creator}</bdi>{guide}</p>{github_credit(entry)}{agent_meta}{disclosure}{preview_credit}</section></article>')

def structured_data(value):
    data = json.dumps({"@context": "https://schema.org", **value}, ensure_ascii=True).replace("<", "\\u003c")
    return f'<script type="application/ld+json">{data}</script>'


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base-url", default=BASE)
    parser.add_argument("--web-analytics", action="store_true",
                        help="Include the Cloudflare page-view beacon (production only)")
    parser.add_argument("--out", default="_site", type=Path)
    parser.add_argument("--featured-telemetry-endpoint", default="")
    args = parser.parse_args()
    base = args.base_url.rstrip("/") + "/"
    verify_url(base)
    if args.web_analytics and base != BASE:
        parser.error("--web-analytics requires the production base URL")
    tracking = args.featured_telemetry_endpoint
    if tracking:
        verify_url(tracking)
        endpoint = urlsplit(tracking)
        owner_host = endpoint.hostname or ""
        if base != BASE or not (owner_host == "gameshelf.top" or owner_host.endswith(".gameshelf.top")) or endpoint.path != "/featured-event" or endpoint.query or endpoint.fragment:
            parser.error("Telemetry requires the production domain and an owned /featured-event endpoint")
    tracker_pages = []
    out = args.out
    versions = {key: sha256((HERE/"assets"/name).read_bytes()).hexdigest()[:10]
                for key,name in {"STYLEVER":"style.css", "SCRIPTVER":"i18n.js", "CATALOGVER":"catalog.js",
                                 "MARKVER":"game-shelf-mark.svg", "CHRISTMASVER":"christmas-theme.css"}.items()}
    home, game = [(HERE/"templates"/f"{n}.html").read_text() for n in ("index", "game")]
    catalog = []
    for path in sorted((HERE/"games").glob("*.json")):
        try:
            entry = json.loads(path.read_text())
            verify(entry, path.stem)
        except ValueError as exc:
            raise SystemExit(f"{path.name}: {exc}") from exc
        catalog.append(entry)
    if not catalog:
        raise SystemExit("Catalog must contain at least one game")
    validate_launch_sources(catalog)
    validate_prompts(catalog)
    for slug in PIXEL_ART:
        if slug not in {entry["slug"] for entry in catalog} or not (HERE/"assets"/"previews"/"detail"/f"{slug}.webp").is_file():
            raise SystemExit(f"Missing game or detail screenshot: {slug}")
    comparisons_by_game = challenge_links(catalog)
    seasonal = holiday_entries(catalog)
    versions["SEASONAL_NAV"] = bool(seasonal)
    seasonal_slugs = {e["slug"] for e in seasonal}
    catalog.sort(key=lambda e: (not has_gameplay_preview(e), e["slug"] != "cloudtail", e["title"].casefold()))
    out.mkdir(parents=True, exist_ok=True)
    for asset in (HERE/"assets").iterdir():
        if asset.is_dir():
            shutil.copytree(asset,out/asset.name,dirs_exist_ok=True)
        else:
            shutil.copyfile(asset,out/asset.name)
    render_social_cards(catalog, out)
    rights_template = (HERE/"templates"/"rights.html").read_text()
    locations = []
    for lang,prefix in LOCALES.items():
        d = MESSAGES[lang]
        tx = TEXT[lang]
        preview_path = "../"*prefix.count("/") or "./"
        local_base=base+prefix
        home_heading = "Game Shelf | " + tx["play"]
        if lang == "en":
            home_heading = "Game Shelf | Discover and play AI-made browser games"
        def emit(route, template, **kwargs):
            folder=out/prefix/route
            folder.mkdir(parents=True,exist_ok=True)
            loc=base+prefix+route
            section = "browse" if not route or route.startswith("page/") else ""
            header = site_header(kwargs["ROOT"],kwargs["ASSETS"],versions["MARKVER"],section,lang=lang,seasonal=versions["SEASONAL_NAV"])
            (folder/"index.html").write_text(apply_static(render(template, HEADER=header, **kwargs, **versions),lang))
            locations.append(loc)
            if tracking and (route.startswith("games/") or not route):
                tracker_pages.append((folder / "index.html", "../" * (prefix+route).count("/")))
        total_pages = (len(catalog) + PAGE_SIZE - 1) // PAGE_SIZE
        for page in range(1, total_pages + 1):
            route = page_route(page)
            offset = (page - 1) * PAGE_SIZE
            end = offset + PAGE_SIZE
            relative_root = "../" * route.count("/")
            catalog_assets = relative_root + preview_path if relative_root else preview_path
            if page == 1:
                headline, summary = HOME_SHARE[lang]
                heading = f"{headline} | Game Shelf"
                share_image = "home-card-zh.jpg" if lang == "zh-Hans" else "home-card.jpg"
                social = social_meta(base, heading, summary, "social/" + share_image)
            else:
                heading = home_heading + " · " + page_label(lang, page)
                summary = tx["intro"]
                social = collection_social(base, heading, summary, catalog[offset:end], display_title, lang)
            listing = structured_data({"@type":"CollectionPage","url":local_base+route,"name":heading,"inLanguage":lang,
                "mainEntity":{"@type":"ItemList","itemListElement":[{"@type":"ListItem","position":i,"name":display_title(e,lang),
                "url":local_base+f'games/{e["slug"]}/'} for i,e in enumerate(catalog[offset:end],offset+1)]}})
            visible = "".join(card(e,catalog_assets,eager=i<4,root=relative_root,order=offset+i,lang=lang) for i,e in enumerate(catalog[offset:end]))
            parked = [(i,e) for i,e in enumerate(catalog) if i<offset or i>=end]
            inactive = ('<template data-catalog-reserve>' +
                "".join(card(e,catalog_assets,root=relative_root,order=i,lang=lang) for i,e in parked) + '</template>') if parked else ""
            emit(route,home, **meta(base,route,lang,heading,summary), SOCIAL=social, SCHEMA=listing,
                 ROOT=relative_root or "./", ASSETS=catalog_assets, PAGE=str(page), PAGESIZE=str(PAGE_SIZE),
                 CARDS=visible, RESERVE=inactive, PAGER=pagination(lang,page,total_pages,relative_root),
                 FILTERS=filters(catalog,lang), TOTAL=str(len(catalog)),
                 FILTERTITLE=escape(CATALOG_COPY[lang][0]), SEARCHLABEL=escape(CATALOG_COPY[lang][1]),
                 EDITOR=editor_picks(catalog,lang,catalog_assets,d,MODELS) if page==1 else "",
                 NEWEST=(newest(catalog,lang)+holiday_home_link(lang, relative_root, seasonal)) if page==1 else "",
                 RACES=escape(RACE_LABEL.get(lang,["AI racing comparison"])[0]), RACEURL=RACE_ROUTE)
        emit("rights/",rights_template, **meta(base,"rights/",lang,d["rightsLink"]+" | Game Shelf",RIGHTS_TEXT[lang]),
             ROOT="../", ASSETS="../"+preview_path, REPOSITORY=REPOSITORY, RIGHTS=escape(RIGHTS_TEXT[lang]),
             SOCIAL=social_meta(base, d["rightsLink"]+" | Game Shelf", RIGHTS_TEXT[lang], GENERIC, "Game Shelf"))
        for raw in catalog:
            entry = {**raw, "description":DESCRIPTIONS.get(raw["slug"],{}).get(lang,raw["description"])}
            route=f'games/{entry["slug"]}/'
            location=local_base + route
            name = display_title(entry, lang)
            item={"@type":"VideoGame","name":name,"url":entry["url"],"description":entry["description"],
                  "genre":d.get("genre_"+entry["genre"],GENRES[entry["genre"]]),"gamePlatform":"Web browser",
                  "creator":{"@type":"Thing","name":entry["creator"]}}
            if name != entry["title"]:
                item["alternateName"] = entry["title"]
            if "preview_source" in entry:
                item["image"]=base+f'previews/{entry["slug"]}.webp'
            schema=structured_data({"@type":"WebPage","url":location,"name":name,"inLanguage":lang,"mainEntity":item})
            assets="../../"+preview_path
            emit(route,game,**meta(base,route,lang,name+" | Game Shelf",entry.get("search_description", {}).get(lang, entry["description"])),
                 ROOT="../../", ASSETS=assets, SCHEMA=schema,
                 SOCIAL=social_meta(base, name+" | Game Shelf", game_share_description(entry, lang, MODELS), game_image(raw),
                                    name if has_gameplay_preview(raw) else "Game Shelf"),
                 ARTICLE=detail(entry,assets,lang,comparisons_by_game.get(entry["slug"], ()), entry["slug"] in seasonal_slugs))
    locations.extend(add_topics(catalog, MODELS, GENRES, base, out, (HERE/"templates"/"model-topic.html").read_text(),
                                render, structured_data, versions))
    if tracking:
        tracker_version = sha256((HERE/"assets/featured-metrics.js").read_bytes()).hexdigest()[:10]
        for page, prefix_path in tracker_pages:
            before, closing, after = page.read_text().rpartition("</body>")
            if not closing:
                raise ValueError(f"Missing body in {page}")
            code = f'<script defer src="{prefix_path}featured-metrics.js?v={tracker_version}" data-endpoint="{escape(tracking, quote=True)}"></script>'
            page.write_text(before + code + closing + after)
    if args.web_analytics:
        # Only generated catalog pages, not copied assets or creator games.
        for location in locations:
            route = location.removeprefix(base)
            page = out / route / "index.html"
            html = page.read_text()
            before, closing, after = html.rpartition("</body>")
            if not closing or "data-cf-beacon" in html:
                raise ValueError(f"Unexpected analytics markup for {route}")
            page.write_text(before + WEB_ANALYTICS + closing + after)
    (out/".nojekyll").touch()
    (out/"robots.txt").write_text(f"User-agent: *\nAllow: /\nSitemap: {base}sitemap.xml\n")
    (out/"sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
        "".join(f"<url><loc>{escape(u)}</loc></url>" for u in locations) + "</urlset>\n")
    print(f"Built {len(catalog)} game(s) and {len(locations)} indexable URLs in {len(LOCALES)} languages")

if __name__ == "__main__":
    main()
