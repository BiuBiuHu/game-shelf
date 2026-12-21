"""Regenerate optimized variants from existing credited WebP screenshot files (requires Pillow)."""
from base64 import b64encode
from io import BytesIO
import json
from pathlib import Path
import sys
from PIL import Image

root = Path(__file__).resolve().parents[1]
previews = root / "assets/previews"
small = previews / "small"
small.mkdir(exist_ok=True)
chosen = ("embervale", "the-bell-pond", "storm-run", "aurelia-isle-of-light", "cloudtail", "breakwater", "emberheart", "emberhold", "uno-serra-do-sol")
out = {}
for slug in chosen:
    original = previews / f"{slug}.webp"
    game = json.loads((root / "games" / f"{slug}.json").read_text())
    if not game.get("preview_source"):
        sys.exit(f"Missing screenshot source: {slug}")
    with Image.open(original) as im:
        im = im.convert("RGB")
        thumb = im.resize((360, 202), Image.Resampling.LANCZOS)
        buf = BytesIO()
        thumb.save(buf, "WEBP", quality=65, method=6)
        dest = small / f"{slug}.webp"
        # Keep the original as primary at high DPI and never ship a larger alternate.
        if slug != "embervale" and len(buf.getvalue()) < .85 * original.stat().st_size:
            dest.write_bytes(buf.getvalue())
        else:
            dest.unlink(missing_ok=True)
        tiny = BytesIO()
        im.resize((20, 11), Image.Resampling.LANCZOS).save(tiny, "WEBP", quality=40, method=6)
        out[slug] = b64encode(tiny.getvalue()).decode("ascii")
(previews / "quick.json").write_text(json.dumps(out,indent=2)+"\n")
