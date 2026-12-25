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

def preview_variant(slug, kind):
    """Return the canonical variant, or an existing suffix-named variant.

    Keep prior URLs usable while including all verified image sizes.
    """
    if kind not in ("small", "detail"):
        raise ValueError("Unsupported screenshot variant")
    preferred = ROOT / kind / f"{slug}.webp"
    legacy = ROOT / f"{slug}-{kind}.webp"
    return next((path for path in (preferred, legacy) if path.is_file()), None)


def responsive_preview(slug, assets, sizes):
    small = preview_variant(slug, "small")
    if small is None:
        return ""
    path = small.relative_to(ROOT).as_posix()
    return (f' srcset="{assets}previews/{path} 360w, {assets}previews/{slug}.webp 480w"'
            f' sizes="{sizes}"')
