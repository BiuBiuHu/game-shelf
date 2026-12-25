"""Static social previews; previews are fetched by social crawlers, not page visitors."""
from html import escape
from urllib.parse import urlsplit
from PIL import Image, ImageDraw, ImageOps
from quick_art import ROOT, has_gameplay_preview, preview_variant

SIZE = (1200, 630)
COMPACT_SIZE = (600, 600)
MARK = "social/share-icon.png"
BRAND_PREVIEW = "social/chat/game-shelf-logo.jpg"
GENERIC = "social/directory-card.jpg"


def mark(size):
    """Match the site's purple arcade cabinet, readable at thumbnail sizes."""
    img = Image.new("RGBA", (256, 256))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle((0, 0, 255, 255), 58, fill="#513484")
    d.rounded_rectangle((57, 45, 199, 161), 14, fill="#ede0ff")
    d.rounded_rectangle((78, 63, 178, 138), 9, fill="#361f5d")
    d.polygon([(112, 76), (112, 125), (151, 100)], fill="#ffe090")
    d.rounded_rectangle((48, 176, 208, 199), 9, fill="#ffe090")
    d.rounded_rectangle((65, 197, 91, 219), 5, fill="#ffe090")
    d.rounded_rectangle((165, 197, 191, 219), 5, fill="#ffe090")
    return img.resize((size, size), Image.Resampling.LANCZOS)


def compact_path(image):
    """Query-free path for chat crawlers; the original wide image stays available."""
    return "social/chat/" + image.removeprefix("social/").split("?", 1)[0]


def save_compact(source, out, path, variant):
    # On the home art the gameplay starts on the right; avoid clipping its headline.
    x_focus = 1.0 if variant == "home" else 0.28 if path == "social/games/tire-money.jpg" else 0.5
    centering = (x_focus, 0.5)
    compact = ImageOps.fit(source, COMPACT_SIZE, Image.Resampling.LANCZOS, centering=centering)
    if variant != "generic":
        badge = mark(122)
        compact.paste(badge, (434, 38), badge)
    dest = out / compact_path(path)
    dest.parent.mkdir(parents=True, exist_ok=True)
    # Preserve the full-size gameplay image; only the compact chat variant has a strict byte budget.
    for quality in range(82, 27, -5):
        compact.save(dest, quality=quality, optimize=True, progressive=False)
        if dest.stat().st_size < 100_000:
            break
    else:
        raise ValueError(f"Compact social preview exceeded budget: {path}")


def render_social_cards(catalog, out):
    directory = out / "social"
    directory.mkdir(parents=True, exist_ok=True)
    mark(180).save(out / MARK)
    brand = Image.new("RGB", COMPACT_SIZE, "#513484")
    badge = mark(590)
    brand.paste(badge, (5, 5), badge)
    brand_path = out / BRAND_PREVIEW
    brand_path.parent.mkdir(parents=True, exist_ok=True)
    brand.save(brand_path, quality=88, optimize=True, progressive=False)
    generic = Image.new("RGB", SIZE, "#1c1435")
    draw = ImageDraw.Draw(generic)
    for i in range(15):
        inset = i * 21 - 90
        draw.rounded_rectangle((240 + inset, -100 + inset, 960 - inset, 730 - inset),
                               76, outline="#402a68", width=2)
    generic.paste(mark(262), (469,184), mark(262))
    generic.save(out / GENERIC, quality=88, optimize=True)
    save_compact(generic, out, GENERIC, "generic")
    for name in ("home-card.jpg", "home-card-zh.jpg"):
        with Image.open(directory / name) as home:
            save_compact(home.convert("RGB"), out, "social/" + name, "home")
    game_dir = directory / "games"
    game_dir.mkdir(exist_ok=True)
    for entry in catalog:
        if not has_gameplay_preview(entry):
            continue
        slug = entry["slug"]
        thumb = ROOT / f"{slug}.webp"
        detail = preview_variant(slug, "detail")
        with Image.open(detail if detail is not None else thumb) as source:
            # Leave the screenshot intact instead of cropping off the HUD.
            canvas = Image.new("RGB", SIZE, "#1c1435")
            shot = ImageOps.contain(source.convert("RGB"), SIZE, Image.Resampling.LANCZOS)
            canvas.paste(shot, ((SIZE[0]-shot.width)//2, (SIZE[1]-shot.height)//2))
        save_compact(canvas, out, "social/games/" + slug + ".jpg", "game")
        # Both the logo and its padding survive a centered 1:1 crop.
        badge = mark(132)
        canvas.paste(badge, (735, 45), badge)
        canvas.save(game_dir / f"{slug}.jpg", quality=88, optimize=True)


def social_meta(base, heading, description, image, alt=None):
    logo = escape(base + BRAND_PREVIEW, quote=True)
    wide = escape(base + image, quote=True)
    compact = escape(base + compact_path(image), quote=True)
    favicon = escape(urlsplit(base).path.rstrip("/") + "/favicon.ico", quote=True)
    title = escape(heading, quote=True)
    text = escape(description, quote=True)
    image_alt = escape(alt or heading, quote=True)
    return (
        '<meta property="og:site_name" content="Game Shelf">'
        f'<meta property="og:title" content="{title}">'
        f'<meta property="og:description" content="{text}">'
        # The observed compact DingTalk card places its first preview by the domain.
        # Other clients can use the alternate screenshot; X gets the wide image.
        f'<meta property="og:image" content="{logo}">'
        '<meta property="og:image:type" content="image/jpeg">'
        '<meta property="og:image:width" content="600">'
        '<meta property="og:image:height" content="600">'
        '<meta property="og:image:alt" content="Game Shelf">'
        f'<meta property="og:image" content="{compact}">'
        f'<meta property="og:image:alt" content="{image_alt}">'
        '<meta property="og:image:type" content="image/jpeg">'
        '<meta property="og:image:width" content="600">'
        '<meta property="og:image:height" content="600">'
        '<meta name="twitter:card" content="summary_large_image">'
        f'<meta name="twitter:title" content="{title}">'
        f'<meta name="twitter:description" content="{text}">'
        f'<meta name="twitter:image" content="{wide}">'
        f'<meta name="twitter:image:alt" content="{image_alt}">'
        f'<link rel="icon" href="{favicon}" type="image/x-icon" sizes="16x16 32x32 48x48 96x96">'
        f'<link rel="image_src" href="{logo}">'
        f'<link rel="apple-touch-icon" sizes="180x180" href="{escape(base + MARK, quote=True)}">'
    )


def game_image(entry):
    return f'social/games/{entry["slug"]}.jpg?v=2' if has_gameplay_preview(entry) else GENERIC


def collection_social(base, heading, description, entries, display_title, lang):
    lead = next((e for e in entries if has_gameplay_preview(e)), None)
    return social_meta(base, heading, description, game_image(lead) if lead else GENERIC,
                       display_title(lead, lang) if lead else "Game Shelf")
