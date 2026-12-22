"""Homepage editorial picks. Entries must have a credited gameplay preview."""
from html import escape
from game_titles import display_title
from quick_art import quick_bg, responsive_preview, FEATURED_SIZES, has_gameplay_preview

PICKS = ("embervale", "aurelia-isle-of-light", "storm-run")
MARKET_PICKS = {"es": ("uno-serra-do-sol", "aurelia-isle-of-light", "storm-run")}
# Rotate this slot after each model launch with a verified game and real screenshot.
LAUNCH_PICK = "tire-money"
MARKET_LEAD_SIZES = "(min-width: 1480px) 470px, (min-width: 701px) 38vw, 54vw"
COPY = {
    "en": ("Editor’s picks", "Play something new today.", "From desktop adventures to mobile puzzles. No account needed.", "Browse all games"),
    "zh-Hans": ("编辑精选", "今天玩点没见过的。", "从桌面冒险到手机解谜。试玩跳转作者原站，不用登录。", "浏览全部游戏"),
    "zh-Hant": ("編輯精選", "今天玩點沒見過的。", "從桌面冒險到手機解謎。試玩跳轉作者原站，不用登入。", "瀏覽全部遊戲"),
    "es": ("Selección editorial", "Del circuito al rompecabezas.", "Prueba la carrera de GPT‑6.3 Astra, con una versión táctil aparte, o planea hacia un faro. Sin cuenta.", "Ver todos los juegos"),
    "pt": ("Seleção editorial", "Jogue algo novo hoje.", "De aventuras no PC a puzzles no celular. Não é preciso criar conta.", "Ver todos os jogos"),
    "fr": ("La sélection", "Jouez à quelque chose de nouveau.", "Des aventures sur PC aux puzzles sur mobile. Aucun compte requis.", "Voir tous les jeux"),
    "de": ("Redaktionstipps", "Spiel heute mal etwas Neues.", "Von PC-Abenteuern bis zu Handy-Rätseln. Kein Konto nötig.", "Alle Spiele ansehen"),
    "ja": ("編集部のおすすめ", "今日は新しいゲームを。", "PCの冒険からスマホのパズルまで。アカウントは不要です。", "すべてのゲームを見る"),
    "ko": ("에디터 추천", "오늘은 새로운 게임을 즐겨 보세요.", "PC 모험부터 모바일 퍼즐까지. 계정이 필요 없습니다.", "모든 게임 보기"),
    "ar": ("اختيارات المحررين", "جرّب لعبة جديدة اليوم.", "من مغامرات الحاسوب إلى ألغاز الهاتف. لا حاجة إلى حساب.", "تصفّح جميع الألعاب"),
    "hi": ("संपादक की पसंद", "आज कुछ नया खेलें।", "पीसी एडवेंचर से मोबाइल पहेलियों तक। खाते की ज़रूरत नहीं।", "सभी गेम देखें"),
    "id": ("Pilihan editor", "Mainkan sesuatu yang baru hari ini.", "Dari petualangan PC hingga puzzle ponsel. Tidak perlu akun.", "Lihat semua game"),
    "ru": ("Выбор редакции", "Сыграйте сегодня во что-то новое.", "От приключений на ПК до мобильных головоломок. Аккаунт не нужен.", "Смотреть все игры"),
    "it": ("Scelti dalla redazione", "Oggi gioca a qualcosa di nuovo.", "Dalle avventure per PC ai puzzle su mobile. Non serve un account.", "Sfoglia tutti i giochi"),
    "tr": ("Editörün seçimi", "Bugün yeni bir şey oyna.", "Bilgisayar maceralarından mobil bulmacalara. Hesap gerekmiyor.", "Tüm oyunlara göz at"),
}

def editor_picks(entries, lang, assets, messages, models):
    by_slug = {entry["slug"]: entry for entry in entries if has_gameplay_preview(entry)}
    slugs = MARKET_PICKS.get(lang, PICKS)
    # Keep eligible local picks, then fill empty slots using eligible defaults and the catalog.
    ranked = dict.fromkeys((*slugs[:2], LAUNCH_PICK, *slugs[2:], *PICKS, *by_slug))
    picks = [by_slug[slug] for slug in ranked if slug in by_slug][:3]
    if not picks:
        return ""
    kicker, title, description, browse = COPY[lang]
    cards = []
    for i, entry in enumerate(picks):
        slug, name = entry["slug"], display_title(entry, lang)
        devices = frozenset(entry.get("devices", []))
        device_key = {
            frozenset({"pc"}): "devicePC", frozenset({"mobile"}): "deviceMobile",
            frozenset({"pc", "mobile"}): "deviceBoth",
        }.get(devices, "deviceUnknown")
        model = " · ".join(models[key] for key in entry.get("models", []))
        label = " · ".join(part for part in (messages[device_key], model) if part)
        lead = " deck-lead" if not i else ""
        priority = 'fetchpriority="high"' if not i else 'fetchpriority="low"'
        sizes = FEATURED_SIZES if i else MARKET_LEAD_SIZES
        sources = responsive_preview(slug, assets, sizes) if i or lang in MARKET_PICKS else ""
        cards.append(
            f'<a class="deck-tile{lead}" data-feature-pick="{slug}" data-feature-slot="{i+1}" href="games/{slug}/" target="_blank" rel="noopener"{quick_bg(slug)}>'
            f'<img src="{assets}previews/{slug}.webp"{sources} alt="" width="480" height="270" loading="eager" decoding="async" {priority}>'
            f'<div><small><bdi>{escape(label)}</bdi></small><strong><bdi>{escape(name)}</bdi></strong></div></a>'
        )
    return (
        '<section class="feature-deck" aria-labelledby="deck-title" data-editor-picks>'
        f'<div class="deck-copy"><p class="deck-kicker">Game Shelf · {escape(kicker)}</p>'
        f'<p class="deck-title" id="deck-title">{escape(title)}</p><p class="deck-description">{escape(description)}</p>'
        f'<a class="deck-browse" href="#games">{escape(browse)} <span aria-hidden="true">↓</span></a></div>'
        f'<div class="deck-grid">{"".join(cards)}</div></section>'
    )
