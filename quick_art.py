"""Helpers for same-origin responsive and inline first-screen previews."""
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parent / "assets" / "previews"
TINY = json.loads((ROOT / "quick.json").read_text())
CATALOG_SIZES = "(min-width: 1480px) 278px, (min-width: 1240px) 19vw, (min-width: 960px) 25vw, (min-width: 621px) 31vw, 46vw"
FEATURED_SIZES = "(min-width: 1100px) 340px, (min-width: 701px) 28vw, 32vw"

def has_gameplay_preview(entry):
    return bool(entry.get("preview_source") and entry.get("preview_kind", "gameplay") == "gameplay"
                and (ROOT / f'{entry["slug"]}.webp').is_file())

def quick_bg(slug):
    tiny = TINY.get(slug, "")
    if not tiny or not re.fullmatch(r"[A-Za-z0-9+/=]{1,512}", tiny):
        return ""
    return f' style="background-image:url(data:image/webp;base64,{tiny})"'

def responsive_preview(slug, assets, sizes):
    if not (ROOT / "small" / f"{slug}.webp").is_file():
        return ""
    return (f' srcset="{assets}previews/small/{slug}.webp 360w, {assets}previews/{slug}.webp 480w"'
            f' sizes="{sizes}"')
