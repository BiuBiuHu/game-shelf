"""Validate catalog entries and generate GitHub Pages-ready static HTML."""
import argparse
from html import escape
from hashlib import sha256
import json
from pathlib import Path
import re
import shutil
from urllib.parse import urlsplit

HERE = Path(__file__).resolve().parent
BASE = "https://biubiuhu.github.io/game-shelf/"
REPOSITORY = "https://github.com/BiuBiuHu/game-shelf"
REQUIRED = {"slug", "title", "description", "url", "creator", "tags"}
OPTIONAL = {"creator_url", "subtitle", "language_note", "controls", "guide_url"}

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
    for key in ("url", "creator_url", "guide_url"):
        if key in entry:
            verify_url(entry[key])
    for key, limit in {"title": 80, "description": 280, "creator": 80, "subtitle": 100, "language_note": 180}.items():
        if key in entry:
            verify_text(entry[key], limit)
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

def cover(entry, root):
    if entry["slug"] == "cloudtail":
        return f'<img width="640" height="390" src="{root}cover.svg" alt="" decoding="async">'
    return '<div class="game-art" aria-hidden="true">◆</div>'

def translation(entry, key):
    return f' data-i18n="{key}"' if entry["slug"] == "cloudtail" else ""

def tags(entry):
    keys = {"Platformer": "platformer", "Pixel art": "pixel", "Keyboard & touch": "keyboardTouch"}
    return '<div class="tags">' + "".join(f'<span class="tag"{translation(entry, keys[t]) if t in keys else ""}>{escape(t)}</span>' for t in entry["tags"]) + '</div>'

def play(entry):
    return f'<a class="btn primary" href="{escape(entry["url"])}" rel="external noreferrer"> <span data-i18n="play">Play on original site</span></a>'

def card(entry):
    path = f'games/{entry["slug"]}/'
    return (f'<article class="feature">{cover(entry, "")}<div class="copy"><h3><a href="{path}"{translation(entry, "cloudTitle")}>{escape(entry["title"])}</a></h3>'
            f'<p{translation(entry, "cloudDesc")}>{escape(entry["description"])}</p>{tags(entry)}<div class="actions">{play(entry)}'
            f'<a class="btn" href="{path}"> <span data-i18n="details">Controls &amp; details</span></a></div></div></article>')

def detail(entry):
    creator = escape(entry["creator"])
    if "creator_url" in entry:
        creator = f'<a href="{escape(entry["creator_url"])}" rel="external noreferrer">{creator}</a>'
    guide = f' · <a href="{escape(entry["guide_url"])}" rel="external noreferrer"> <span data-i18n="guide">Creator’s guide</span></a>.' if "guide_url" in entry else ""
    controls = entry.get("controls", [])
    ctrl = {"Keyboard": ("keyboard", "movement"), "Touch": ("touch", "touchControls")}
    instructions = ('<h2 data-i18n="how">How to play</h2><dl>' + "".join(f'<dt{translation(entry, ctrl[label][0]) if label in ctrl else ""}>{escape(label)}</dt><dd{translation(entry, ctrl[label][1]) if label in ctrl else ""}>{escape(note)}</dd>' for label,note in controls) + '</dl>') if controls else ""
    subtitle = f'<p>{escape(entry["subtitle"])}</p>' if "subtitle" in entry and entry["slug"] != "cloudtail" else ""
    note = escape(entry.get("language_note", ""))
    return (f'<article><div class="feature">{cover(entry, "../../")}<div class="copy"><p class="eyebrow"> <span data-i18n="pick">Game Shelf pick</span></p>'
            f'<h1 class="game-title" data-game-title{translation(entry, "cloudTitle")}>{escape(entry["title"])}</h1>{subtitle}<p{translation(entry, "cloudDesc")}>{escape(entry["description"])}</p>{tags(entry)}'
            f'<div class="actions">{play(entry)}<button class="btn" type="button" data-share hidden> <span data-i18n="copy">Copy game link</span></button></div>'
            f'<p role="status" class="status"></p><p class="note"><span data-i18n="opens">Opens the creator’s game.</span> <span{translation(entry, "cloudNote")}>{note}</span></p></div></div>'
            f'<section class="info">{instructions}<p><span data-i18n="creator">Created by</span> <bdi>{creator}</bdi>{guide}</p></section></article>')

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base-url", default=BASE)
    parser.add_argument("--out", default="_site", type=Path)
    args = parser.parse_args()
    base = args.base_url.rstrip("/") + "/"
    verify_url(base)
    out = args.out
    versions = {key: sha256((HERE/"assets"/name).read_bytes()).hexdigest()[:10]
                for key,name in {"STYLEVER":"style.css", "SCRIPTVER":"i18n.js"}.items()}
    home, game = [(HERE/"templates"/f"{n}.html").read_text() for n in ("index", "game")]
    catalog, urls = [], set()
    for path in sorted((HERE/"games").glob("*.json")):
        try:
            entry = json.loads(path.read_text())
            verify(entry, path.stem)
            url = entry["url"].split("#", 1)[0].rstrip("/")
            if url in urls:
                raise ValueError("Duplicate game URL")
            urls.add(url)
        except ValueError as exc:
            raise SystemExit(f"{path.name}: {exc}") from exc
        catalog.append(entry)
    if not catalog:
        raise SystemExit("Catalog must contain at least one game")
    out.mkdir(parents=True, exist_ok=True)
    for asset in (HERE/"assets").iterdir():
        shutil.copyfile(asset,out/asset.name)
    contribution = REPOSITORY + "/blob/main/CONTRIBUTING.md"
    (out/"index.html").write_text(render(home, ROOT="./", CANONICAL=escape(base), CARDS="".join(map(card,catalog)), CONTRIBUTE=contribution, REPOSITORY=REPOSITORY, **versions))
    locations = [base]
    for entry in catalog:
        route = f'games/{entry["slug"]}/'
        location = base + route
        directory = out/route
        directory.mkdir(parents=True, exist_ok=True)
        (directory/"index.html").write_text(render(game, ROOT="../../", CANONICAL=escape(location), TITLE=escape(entry["title"]),
            DESCRIPTION=escape(entry["description"]), ARTICLE=detail(entry), CONTRIBUTE=contribution, **versions))
        locations.append(location)
    (out/".nojekyll").touch()
    (out/"sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
        "".join(f"<url><loc>{escape(u)}</loc></url>" for u in locations) + "</urlset>\n")
    print(f"Built {len(catalog)} game(s)")

if __name__ == "__main__":
    main()
