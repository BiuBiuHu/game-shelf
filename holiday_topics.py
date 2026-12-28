"""Evergreen seasonal collection, with editorially verified browser games."""
from html import escape
from quick_art import has_gameplay_preview

ROUTE = "christmas-games/"
# Only previously verified titles with an actual gameplay preview and creator evidence.
# Distinct builds of Christmas Express remain individually labeled and link to their
# existing shared-brief comparison. Do not claim each build is a different game.
SLUGS = (
    "snowball-rescue",
    "snow-day-frostwood",
    "tilt-the-season",
    "too-many-presents",
    "find-santa-in-korea", "tinsel-line", "christmas-express-opus", "knot-before-christmas",
    "not-even-a-mouse", "par-three", "seen-gerald", "grand-humbug",
    "christmas-express-sonnet", "christmas-express-helium", "snowball-panda",
    "elephant-in-the-room", "some-assembly-required", "more-of-gravy",
    "first-no-l", "potkukelkka", "scuff-club", "christmas-express-muse",
    "santa-unseen",
)

# Localized title and introduction answer the actual holiday gaming search
# intent without claiming that an individual game has been tested on every device.
COPY = {
    "en": ("Christmas Games Online — Play AI-Made Browser Games",
           "Play Christmas and winter games online: drive gift trains, untangle festive lights, sneak around as a tiny mouse, or try snowy mini-golf. Explore AI-made browser games with real screenshots, device notes and links to each creator's original game."),
    "zh-Hans": ("圣诞游戏在线玩：AI 制作的网页游戏",
                "在线试玩圣诞与冬日网页游戏：驾驶送礼火车、解开圣诞灯串、扮演小老鼠送礼，或挑战雪地迷你高尔夫。每个作品标明制作模型、真实游戏截图、适用设备和作者原站。"),
    "zh-Hant": ("聖誕遊戲線上玩：AI 製作的網頁遊戲",
                "線上試玩聖誕與冬日網頁遊戲：駕駛送禮火車、解開聖誕燈串、扮演小老鼠送禮，或挑戰雪地迷你高爾夫。每個作品標明製作模型、真實遊戲截圖、適用裝置與作者原站。"),
    "es": ("Juegos de Navidad online creados con IA",
           "Juega a juegos navideños y de invierno en el navegador: trenes de regalos, luces enredadas, un ratón mensajero y minigolf en la nieve. Cada juego incluye imágenes reales, dispositivos, modelo de IA y enlace del creador."),
    "pt": ("Jogos de Natal online criados com IA",
           "Jogue no navegador: trens de presentes, luzes de Natal, um ratinho entregador e minigolfe na neve. Veja imagens reais, dispositivos, modelo de IA e o jogo original de cada criador."),
    "fr": ("Jeux de Noël en ligne créés avec l’IA",
           "Jouez dans votre navigateur : trains de cadeaux, guirlandes à démêler, souris livreuse et minigolf enneigé. Retrouvez de vraies captures, les appareils, le modèle d’IA et le jeu original de chaque créateur."),
    "de": ("Weihnachtsspiele online spielen – KI-Browserspiele",
           "Spiele Weihnachts- und Winterspiele im Browser: Geschenkzüge, Lichterketten, eine kleine Liefermaus und Minigolf im Schnee. Mit echten Spielbildern, Geräten, KI-Modell und Originalspiel des Entwicklers."),
    "ja": ("クリスマスゲームをオンラインで遊ぶ：AIブラウザゲーム",
           "プレゼント列車、クリスマスの電飾パズル、小さなネズミの配達、雪のミニゴルフ。AIで作られた冬のブラウザゲームを、実際の画面・対応端末・モデル・作者の原版リンクとともに紹介します。"),
    "ko": ("크리스마스 게임 온라인 플레이: AI 브라우저 게임",
           "선물 기차, 크리스마스 전구 퍼즐, 작은 생쥐의 선물 배달, 눈밭 미니 골프를 브라우저에서 즐겨 보세요. 실제 게임 화면과 기기 정보, AI 모델, 제작자 원본 링크를 제공합니다."),
    "ar": ("ألعاب عيد الميلاد أونلاين من صنع الذكاء الاصطناعي",
           "العب ألعاب عيد الميلاد والشتاء في المتصفح: قطارات الهدايا وألغاز الأضواء وفأر صغير يوصل الهدايا والغولف فوق الثلج. شاهد لقطات اللعب والأجهزة والنماذج وروابط الألعاب الأصلية."),
    "hi": ("क्रिसमस गेम ऑनलाइन खेलें: AI से बने ब्राउज़र गेम",
           "ब्राउज़र में क्रिसमस और सर्दियों के गेम खेलें: उपहार ट्रेन, रोशनी की पहेलियाँ, उपहार पहुँचाता नन्हा चूहा और बर्फ पर मिनी गोल्फ। असली स्क्रीनशॉट, डिवाइस, मॉडल और रचनाकार का मूल लिंक देखें।"),
    "id": ("Game Natal online buatan AI",
           "Mainkan game Natal dan musim dingin di browser: kereta hadiah, teka-teki lampu, tikus pengantar hadiah dan golf mini di salju. Lihat tangkapan layar asli, perangkat, model AI dan tautan game kreator."),
    "ru": ("Рождественские игры онлайн от ИИ",
           "Играйте в браузере в рождественские и зимние игры: поезда с подарками, головоломки с гирляндами, мышонок-курьер и мини-гольф на снегу. Реальные кадры, устройства, модель ИИ и ссылки на игры авторов."),
    "it": ("Giochi di Natale online creati con l’IA",
           "Gioca nel browser: treni dei regali, luci natalizie da districare, un topolino corriere e minigolf sulla neve. Con immagini reali, dispositivi, modello IA e collegamento al gioco originale dell’autore."),
    "tr": ("Yapay zekâyla yapılan çevrimiçi Noel oyunları",
           "Tarayıcıda Noel ve kış oyunları oyna: hediye trenleri, ışık bulmacaları, hediye taşıyan küçük fare ve karda mini golf. Gerçek oyun görüntüleri, cihazlar, AI modeli ve yapımcının özgün oyun bağlantısı."),
}

def holiday_entries(catalog):
    by_slug = {entry["slug"]: entry for entry in catalog}
    entries = [by_slug[s] for s in SLUGS if s in by_slug
               and by_slug[s].get("models") and by_slug[s].get("evidence_url")
               and by_slug[s].get("devices") and has_gameplay_preview(by_slug[s])]
    return entries if len(entries) >= 4 else []

def holiday_home_link(lang, root, entries):
    if not entries:
        return ""
    return (f'<section class="topic-links" aria-label="{escape(COPY[lang][0])}">'
            f'<a class="btn" data-seasonal-collection href="{escape(root+ROUTE)}">🎄 {escape(COPY[lang][0])}</a></section>')

# Single reusable seasonal navigation slot. Rotate the featured campaign here
# without deleting the previous collection or changing its canonical route.
NAV_LABELS = {
    "en": "Christmas", "zh-Hans": "圣诞游戏", "zh-Hant": "聖誕遊戲",
    "es": "Navidad", "pt": "Natal", "fr": "Noël", "de": "Weihnachten",
    "ja": "クリスマス", "ko": "크리스마스", "ar": "عيد الميلاد",
    "hi": "क्रिसमस गेम", "id": "Natal", "ru": "Рождество",
    "it": "Natale", "tr": "Noel",
}

def seasonal_nav_link(root, lang, active):
    label = NAV_LABELS[lang]
    current = ' aria-current="page"' if active else ""
    return (f'<a class="seasonal-nav" href="{escape(root+ROUTE)}"{current}>'
            f'<span aria-hidden="true">🎄</span><span>{escape(label)}</span></a>')
