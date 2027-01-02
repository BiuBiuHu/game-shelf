"""Editorial collection hub and discoverable exact-model pages."""
from html import escape
from localization import LOCALES, MESSAGES, TEXT, apply_static, meta
from game_translations import DESCRIPTIONS
from game_titles import display_title
from discovery import LABELS, prompt_entries, prompt_section
from challenge_column import COPY as CHALLENGES, ROUTE as CHALLENGE_ROUTE, ROUND_DETAILS, SEARCH_TITLES
from quick_art import has_gameplay_preview
from site_header import site_header
from social_cards import collection_social
from holiday_topics import ROUTE as HOLIDAY_ROUTE, COPY as HOLIDAY_COPY, holiday_entries
from gpt_topic_copy import COPY as GPT_COPY, PICK_LINKS, PICK_SLUGS
from racing_comparison import SOURCE as RACE_SOURCE, SLUGS as RACE_SLUGS, ROUTE as RACE_ROUTE, RACE_COPY, LIGHT_MOBILE_URL

from nightshift_comparison import COPY as NIGHT_COPY, ROUTE as NIGHT_ROUTE, SLUGS as NIGHT_SLUGS, SOURCE as NIGHT_SOURCE

from rockfield_comparison import COPY as ROCK_COPY, ROUTE as ROCK_ROUTE, SLUGS as ROCK_SLUGS, SOURCE as ROCK_SOURCE
from same_brief_rounds import ROUNDS as EDITORIAL_ROUNDS, verified_rounds, route_for, title_for, round_copy
from model_pairs import COPY as PAIR_COPY, VIEW_COPY, ROUTE as PAIR_HUB, MIN_ROUNDS, pairs_from_rounds, pair_route, destination

FAMILIES = {
    "gemini-4-games/": ("Google Gemini 4", ("gemini-4-neon","gemini-4-carbon","gemini-4-hydrogen","gemini-4-argon"), "https://deepmind.google/models/gemini/"),
    "claude-games/": ("Claude", ("claude-opus-5-6","claude-opus-5-5","claude-sonnet-5-6","claude-sonnet-5-5","claude-haiku-5-5","claude-fable-5-2","claude-opus-4-8","claude-opus-4-6"), None),
}
COMPARISON = "ai-tower-defense-comparison/"
COMPARED = ("emberwatch","emberheart","emberhold","lanternward")
COMPARE = {
 "en":"Same brief, different games: GPT‑6.3 Astra vs Gemini 4",
 "zh-Hans":"同一提示词，不同游戏：GPT‑6.3 Astra 对比 Gemini 4",
 "zh-Hant":"同一提示詞，不同遊戲：GPT‑6.3 Astra 與 Gemini 4",
 "es":"Un mismo encargo: GPT‑6.3 Astra frente a Gemini 4",
 "pt":"Mesmo desafio: GPT‑6.3 Astra e Gemini 4",
 "fr":"Même défi : GPT‑6.3 Astra et Gemini 4",
 "de":"Gleiche Aufgabe: GPT‑6.3 Astra und Gemini 4",
 "ja":"同じ課題で比較：GPT‑6.3 Astra と Gemini 4",
 "ko":"같은 과제 비교: GPT‑6.3 Astra와 Gemini 4",
 "ar":"مهمة واحدة: مقارنة GPT‑6.3 Astra وGemini 4",
 "hi":"एक ही चुनौती: GPT‑6.3 Astra और Gemini 4 की तुलना",
 "id":"Brief yang sama: GPT‑6.3 Astra vs Gemini 4",
 "ru":"Одно задание: сравнение GPT‑6.3 Astra и Gemini 4",
 "it":"Stesso compito: GPT‑6.3 Astra e Gemini 4",
 "tr":"Aynı görev: GPT‑6.3 Astra ve Gemini 4",
}
COMPARISON_NOTES = {
 "en":"Adam Holter asked each model for a town builder, tower defense game and survivor-style action game in one browser project. Try the four original builds. The tools and reasoning settings differ; this is a design comparison, not a controlled ranking.",
 "zh-Hans":"Adam Holter 用同一个游戏题目测试模型：把城镇建造、塔防和幸存者式动作合成一个浏览器游戏。下面四款都能试玩。工具和推理设置不同，适合对比玩法，不是公平跑分。",
 "zh-Hant":"Adam Holter 用同一道題測試模型：把城鎮建造、塔防和倖存者式動作合在一款瀏覽器遊戲。四款都可試玩；工具與推理設定不同，不代表公平排名。",
 "es":"Adam Holter pidió un juego de construcción, defensa de torres y supervivencia en el navegador. Prueba cuatro resultados; las herramientas y configuraciones difieren.",
 "pt":"Adam Holter pediu um jogo de construção, defesa de torres e sobrevivência para navegador. Experimente quatro versões; as ferramentas e configurações variam.",
 "fr":"Adam Holter a demandé un jeu de construction, de défense et de survie dans le navigateur. Essayez les quatre versions ; les outils et réglages diffèrent.",
 "de":"Adam Holter bat um Aufbau, Tower Defense und Survival in einem Browserspiel. Probiere vier Ergebnisse aus; Werkzeuge und Einstellungen unterscheiden sich.",
 "ja":"Adam Holter が同じ課題で街づくり・タワーディフェンス・サバイバルを依頼した4作品。ツールや設定は同一ではありません。",
 "ko":"Adam Holter가 같은 건설·타워 디펜스·생존 과제로 만든 네 작품입니다. 도구와 설정은 달랐습니다.",
 "ar":"طلب آدم هولتر لعبة تجمع بناء المدن والدفاع عن الأبراج والبقاء. جرّب أربع نسخ؛ الأدوات والإعدادات مختلفة.",
 "hi":"ऐडम हॉल्टर ने नगर-निर्माण, टावर रक्षा और सर्वाइवल वाला एक ब्राउज़र गेम माँगा। चार संस्करण आज़माएँ; टूल और सेटिंग अलग थे।",
 "id":"Adam Holter meminta satu game browser yang memadukan pembangunan kota, pertahanan menara, dan survival. Coba empat versi dengan alat dan setelan berbeda.",
 "ru":"Адам Холтер запросил строительство города, защиту башен и выживание в одной игре. Попробуйте четыре версии; инструменты и настройки отличались.",
 "it":"Adam Holter ha chiesto un gioco di costruzione, difesa e sopravvivenza. Prova quattro versioni: strumenti e impostazioni erano diversi.",
 "tr":"Adam Holter tek bir tarayıcı oyununda kasaba kurma, kule savunması ve hayatta kalma istedi. Dört sürümü dene; araçlar ve ayarlar farklı.",
}

def challenge_links(catalog):
    """Build reverse links only for rounds whose pages are actually generated."""
    available = {game["slug"] for game in catalog}
    groups = ((0, COMPARISON, COMPARED), (1, RACE_ROUTE, RACE_SLUGS), (2, NIGHT_ROUTE, NIGHT_SLUGS), (3, ROCK_ROUTE, ROCK_SLUGS))
    by_slug = {}
    for index, route, slugs in groups:
        if set(slugs).issubset(available):
            for slug in slugs:
                by_slug.setdefault(slug, []).append((route, index))
    for round_, games in verified_rounds(catalog):
        for game in games:
            by_slug.setdefault(game["slug"], []).append((route_for(round_), -1))
    return by_slug


def localized_challenge_link(route, index, lang):
    registered = next((r for r in EDITORIAL_ROUNDS if route_for(r) == route), None)
    label = title_for(registered, lang) if registered else ROCK_COPY[lang][0] if route==ROCK_ROUTE else CHALLENGES[lang][3][index]
    return CHALLENGES[lang][0] + " · " + label


def model_route(key):
    return key + "-games/"

OPUS56_SEARCH = {
    "en": (
        "Claude Opus 5.6 Games You Can Play Online",
        "Play TIRE MONEY, a 3D browser drifting game credited to Claude Opus 5.6. See the creator’s source, a gameplay screenshot and desktop keyboard controls.",
        "Looking for games made with Claude Opus 5.6? Start with TIRE MONEY, a 3D drifting game by Danteboiz420. We opened the original site and drove the car in a desktop browser.",
        "Start with TIRE MONEY",
        "Use WASD to drive and Space for the handbrake. Try holding a drift around the first roundabout. Mobile play has not been verified.",
        "Read the creator’s model disclosure",
    ),
    "zh-Hans": (
        "Claude Opus 5.6 做的游戏：网页在线试玩",
        "在线试玩 Claude Opus 5.6 制作的网页漂移游戏 TIRE MONEY。查看真实驾驶截图、电脑键盘操作和作者的模型说明。",
        "想看 Claude Opus 5.6 能做出什么样的游戏？先试 Danteboiz420 的 3D 漂移游戏《TIRE MONEY》。我们在电脑浏览器打开作者原站并实测开车。",
        "先试《TIRE MONEY》",
        "用 WASD 驾驶，空格拉手刹，进第一个环岛试着保持漂移。手机触屏未验证。",
        "查看作者的模型说明",
    ),
}

# Keep the existing canonical page for each locale, with real play evidence.
for local_opus in """zh-Hant|Claude Opus 5.6 做的遊戲：網頁線上試玩|在電腦瀏覽器玩 3D 甩尾遊戲 TIRE MONEY。查看實玩畫面、鍵盤操作與作者的模型說明。|先玩《TIRE MONEY》|WASD 駕駛，空白鍵拉手煞車；試著在第一座圓環持續甩尾。尚未驗證手機觸控。|查看作者的模型說明
es|Juegos con Claude Opus 5.6 para jugar en línea|Prueba TIRE MONEY, un juego de derrapes en 3D para navegador. Incluye una captura real, controles de PC y la fuente del autor.|Empieza con TIRE MONEY|Usa WASD para conducir y Espacio para el freno de mano. Prueba un derrape en la primera rotonda. Sin prueba táctil en móvil.|Ver qué modelo usó el autor
pt|Jogos feitos com Claude Opus 5.6 para jogar online|Jogue TIRE MONEY, um jogo 3D de drift no navegador. Veja a imagem de gameplay, os controles no PC e a fonte do criador.|Comece por TIRE MONEY|Use WASD para dirigir e Espaço para o freio de mão. Tente derrapar na primeira rotatória. Controles de toque não verificados.|Veja o modelo indicado pelo criador
fr|Jeux créés avec Claude Opus 5.6 à jouer en ligne|Jouez à TIRE MONEY, un jeu de drift en 3D dans le navigateur. Retrouvez une capture en jeu, les commandes sur ordinateur et la source du créateur.|Commencez par TIRE MONEY|Conduisez avec WASD et utilisez Espace pour le frein à main. Essayez de déraper au premier rond-point. Le tactile n’a pas été vérifié.|Voir le modèle indiqué par le créateur
de|Browser-Spiele mit Claude Opus 5.6 online spielen|Spiele TIRE MONEY, ein 3D-Driftspiel im Browser. Mit Gameplay-Bild, PC-Steuerung und Modellnachweis des Entwicklers.|Probier zuerst TIRE MONEY|Fahre mit WASD, bremse mit der Leertaste. Versuch am ersten Kreisverkehr zu driften. Touch-Steuerung wurde nicht geprüft.|Modellangabe des Entwicklers ansehen
ja|Claude Opus 5.6で作られたブラウザーゲーム|3Dドリフトゲーム「TIRE MONEY」をPCのブラウザーで試せます。実際のゲーム画面、操作方法、制作者のモデル情報を掲載。|まずは「TIRE MONEY」|WASDで運転、スペースでサイドブレーキ。最初のラウンドアバウトでドリフトを試してみましょう。タッチ操作は未検証です。|制作者によるモデル情報を見る
ko|Claude Opus 5.6으로 만든 브라우저 게임|PC 브라우저에서 3D 드리프트 게임 TIRE MONEY를 플레이하세요. 실제 게임 화면, 조작법, 제작자의 모델 출처를 확인할 수 있습니다.|TIRE MONEY부터 플레이하기|WASD로 운전하고 스페이스바로 핸드브레이크를 사용하세요. 첫 회전교차로에서 드리프트를 시도해 보세요. 터치 조작은 확인하지 않았습니다.|제작자가 밝힌 모델 확인하기
ar|ألعاب متصفح صُنعت باستخدام Claude Opus 5.6|جرّب TIRE MONEY، لعبة انجراف ثلاثية الأبعاد في المتصفح. شاهد لقطة من اللعب وتعرّف على تحكم الحاسوب ومصدر النموذج.|ابدأ بلعبة TIRE MONEY|استخدم WASD للقيادة ومفتاح المسافة لفرامل اليد. جرّب الانجراف عند أول دوّار. لم نتحقق من التحكم باللمس.|اطّلع على النموذج الذي ذكره المطوّر
hi|Claude Opus 5.6 से बने ऑनलाइन ब्राउज़र गेम|TIRE MONEY को कंप्यूटर के ब्राउज़र में खेलें। इस 3D ड्रिफ़्ट गेम का असली स्क्रीनशॉट, कंट्रोल और निर्माता का मॉडल स्रोत देखें।|पहले TIRE MONEY खेलें|WASD से गाड़ी चलाएँ और हैंडब्रेक के लिए स्पेस दबाएँ। पहले गोलचक्कर पर ड्रिफ़्ट आज़माएँ। टच कंट्रोल की जाँच नहीं हुई है।|निर्माता ने कौन-सा मॉडल इस्तेमाल किया
id|Game browser buatan Claude Opus 5.6 yang bisa dimainkan online|Mainkan TIRE MONEY, game drift 3D di browser. Lihat tangkapan layar permainan, kontrol PC, dan sumber model dari pembuatnya.|Mulai dengan TIRE MONEY|Pakai WASD untuk menyetir dan Spasi untuk rem tangan. Coba drift di bundaran pertama. Kontrol sentuh belum diverifikasi.|Lihat keterangan model dari pembuat
ru|Браузерные игры, сделанные с Claude Opus 5.6|Играйте в TIRE MONEY, трёхмерную игру про дрифт в браузере. На странице есть кадр из игры, управление на ПК и источник автора.|Начните с TIRE MONEY|Управляйте с помощью WASD, а ручной тормоз включайте пробелом. Попробуйте дрифт на первом кольце. Сенсорное управление не проверено.|Посмотреть, какую модель указал автор
it|Giochi creati con Claude Opus 5.6 da giocare online|Prova TIRE MONEY, un gioco di drift 3D nel browser. Trovi uno screenshot di gioco, i comandi per PC e la fonte del creatore.|Inizia con TIRE MONEY|Usa WASD per guidare e la barra spaziatrice per il freno a mano. Prova a derapare alla prima rotonda. I comandi touch non sono stati verificati.|Vedi il modello indicato dall’autore
tr|Claude Opus 5.6 ile yapılan tarayıcı oyunları|Tarayıcıda 3D drift oyunu TIRE MONEY’yi oyna. Gerçek oyun görüntüsünü, PC kontrollerini ve yapımcının model kaynağını gör.|TIRE MONEY ile başla|WASD ile sür, el freni için Boşluk tuşunu kullan. İlk dönel kavşakta drift yapmayı dene. Dokunmatik kontroller doğrulanmadı.|Yapımcının model açıklamasına bak""".splitlines():
    locale, title, summary, pick, controls, credit = local_opus.split("|")
    OPUS56_SEARCH[locale] = (title, summary, summary, pick, controls, credit)


# Local editorial examples, selected for language-relevant gameplay and observed search demand.
# Do not claim mobile support or an independently measured model ranking.
OPUS_MARKET_PICKS = {
    "en": ("Try these games", "Explore playable Claude Opus 5.6 games: 3D drifting, video store management and physics puzzles. See gameplay, controls and creator sources.", ("last-rewind-video", "ham-sandwich")),
    "zh-Hans": ("更多实玩推荐", "在线试玩 Claude Opus 5.6 制作的 3D 漂移、录像带店经营和物理解谜游戏，查看实玩截图、电脑操作和作者出处。", ("last-rewind-video", "ham-sandwich")),
    "zh-Hant": ("更多實玩推薦", "線上試玩 Claude Opus 5.6 製作的 3D 甩尾、錄影帶店經營與物理解謎遊戲，查看實玩畫面、電腦操作及作者出處。", ("last-rewind-video", "ham-sandwich")),
    "es": ("Juegos para probar", "Juega en línea a juegos creados con Claude Opus 5.6: cuatro en raya, fútbol 3D y derrapes. Capturas reales, controles y fuentes de los autores.", ("cuatro-en-raya", "pase-al-hueco")),
    "pt": ("Jogos para experimentar", "Jogue online jogos criados com Claude Opus 5.6: drift 3D, gestão de videolocadora e quebra-cabeças de física. Imagens reais, controles e fontes.", ("last-rewind-video", "ham-sandwich")),
    "fr": ("Jeux à essayer", "Jouez en ligne à des jeux créés avec Claude Opus 5.6 : drift 3D, gestion de vidéoclub et casse-têtes de physique. Captures, commandes et sources.", ("last-rewind-video", "ham-sandwich")),
    "de": ("Spiele zum Ausprobieren", "Spiele Browsergames mit Claude Opus 5.6: 3D-Drift, Videotheken-Simulation und Physikrätsel. Echte Spielbilder, Steuerung und Quellen.", ("last-rewind-video", "ham-sandwich")),
    "ja": ("日本語で遊べる作品", "Claude Opus 5.6で作られたブラウザーゲーム。日本語の港町RPGやグラスのモグラたたき、3Dドリフトを紹介。実際の画面と作者の情報付き。", ("hodomari-lights", "moglass")),
    "ko": ("추천 게임", "Claude Opus 5.6으로 만든 3D 드리프트, 비디오 대여점 경영, 물리 퍼즐을 브라우저에서 플레이하세요. 실제 화면, 조작법, 제작자 출처를 확인하세요.", ("last-rewind-video", "ham-sandwich")),
    "ar": ("ألعاب للتجربة", "العب ألعاب المتصفح المصنوعة باستخدام Claude Opus 5.6: الانجراف ثلاثي الأبعاد وإدارة متجر أشرطة الفيديو وألغاز الفيزياء. صور لعب وتحكم ومصادر المؤلفين.", ("last-rewind-video", "ham-sandwich")),
    "hi": ("इन खेलों को आज़माएँ", "Claude Opus 5.6 से बने ब्राउज़र गेम खेलें: 3D ड्रिफ्ट, वीडियो दुकान प्रबंधन और भौतिकी पहेलियाँ। वास्तविक स्क्रीनशॉट, कंट्रोल और लेखक के स्रोत देखें।", ("last-rewind-video", "ham-sandwich")),
    "id": ("Game untuk dicoba", "Mainkan game browser buatan Claude Opus 5.6: drift 3D, pengelolaan toko video dan teka-teki fisika. Lihat gameplay, kontrol dan sumber kreator.", ("last-rewind-video", "ham-sandwich")),
    "ru": ("Игры, которые стоит попробовать", "Играйте в браузерные игры на Claude Opus 5.6: 3D-дрифт, управление видеопрокатом и физические головоломки. Кадры, управление и источники авторов.", ("last-rewind-video", "ham-sandwich")),
    "it": ("Giochi da provare", "Gioca online ai giochi creati con Claude Opus 5.6: drift 3D, gestione di una videoteca ed enigmi di fisica. Screenshot, comandi e fonti degli autori.", ("last-rewind-video", "ham-sandwich")),
    "tr": ("Türkçe oynanabilen oyunlar", "Claude Opus 5.6 ile yapılan tarayıcı oyunları: Karaköy vapurunda simit sat, Gelgit'te koş veya 3D drift yap. Gerçek oyun görselleri, kontroller ve kaynaklar.", ("vapurda-simit-opus", "gelgit")),
}


def add_topics(catalog, models, genres, base, out, template, render, structured, versions):
    exact={model_route(k):(name,(k,),({"grok-5": "https://spacexsi.com/news/grok-5", "claude-haiku-5-5": "https://www.anthropic.com/claude-haiku-5-5", "gemini-4-argon": "https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-argon/", "minimax-m3-1-flash": "https://www.minimax.io/blog/minimax-m31f", "ling-3-3-flash": "https://huggingface.co/inclusionAI/Ling-3.3-flash", "kimi-k3-2-flash": "https://www.kimi.com/en/blog/kimi-k3-2-flash", "mistral-5-flash": "https://mistral.ai/news/mistral-5/", "mistral-5-nano": "https://mistral.ai/news/mistral-5/", "muse-glimmer-1-5": "https://research.meta.ai/blog/muse-glimmer-1-5", "hunyuan-hy4-1-flash": "https://github.com/Tencent-Hunyuan/Hy4.1-flash"}.get(k))) for k,name in models.items() if any(k in e.get("models",[]) for e in catalog)}
    parts={e["slug"]:e for e in catalog}
    nights=[parts[s] for s in NIGHT_SLUGS if s in parts]
    has_night=len(nights)==len(NIGHT_SLUGS)
    rocks=[parts[s] for s in ROCK_SLUGS if s in parts]
    has_rock=len(rocks)==len(ROCK_SLUGS)
    editorial_rounds=list(verified_rounds(catalog))
    # Reuse the existing independent round registry and the four legacy verified rounds.
    legacy = [(COMPARISON, COMPARED), (RACE_ROUTE, RACE_SLUGS), (NIGHT_ROUTE, NIGHT_SLUGS), (ROCK_ROUTE, ROCK_SLUGS)]
    pair_rounds = [(route, [parts[s] for s in slugs], "same") for route, slugs in legacy
                   if all(s in parts and parts[s].get("models") and parts[s].get("evidence_url")
                          and has_gameplay_preview(parts[s]) for s in slugs)]
    pair_rounds += [(route_for(round_), games, round_["mode"]) for round_, games in editorial_rounds]
    model_pairs = pairs_from_rounds(pair_rounds)
    seasonal_games = holiday_entries(catalog)
    seasonal_slugs = {e["slug"] for e in seasonal_games}
    groupings={**exact, **FAMILIES}
    pages=[]
    for lang,prefix in LOCALES.items():
        d=MESSAGES[lang]; tx=TEXT[lang]
        directory_links=[]
        def pair_links_for(round_route):
            links=[(pair_route(pair), pair_name(pair,models)) for pair, rows in model_pairs.items()
                   if len(rows)>=MIN_ROUNDS and any(r==round_route for r,_,_ in rows)]
            return [(PAIR_HUB,PAIR_COPY[lang][0])]+links if model_pairs else []
        for route, (name, keys, origin) in groupings.items():
            games=[e for e in catalog if any(m in e.get("models",[]) for m in keys)]
            if not games:
                continue
            directory_links.append((route,name,games))
            titles=", ".join(display_title(e,lang) for e in games)
            heading=tx["model"].format(model=name)
            desc=f'{heading}: {titles}. {tx["play"]}.'
            opener=f'{titles}. {tx["intro"]}'
            extra=""
            if keys==("gpt-6-3-astra",) and lang in GPT_COPY:
                copy=GPT_COPY[lang]
                heading,desc,opener=copy["HEADING"],copy["DESCRIPTION"],copy["INTRO"]
                available = {e["slug"]: e for e in games}
                links = "".join(f'<li><a href="../games/{slug}/">{escape(display_title(available[slug], lang))}</a>: {escape(label)}</li>'
                                for slug,label in zip(PICK_SLUGS,PICK_LINKS[lang]) if slug in available)
                if lang == "tr" and "city-days" in available:
                    links = '<li><a href="../games/city-days/">City Days</a>: Türkçe görev rehberli şehir yaşamı (PC)</li>' + links
                if lang == "tr" and "bogazin-ejderi" in available:
                    links = '<li><a href="../games/bogazin-ejderi/">Boğazın Ejderi</a>: İstanbul üzerinde 3D ejderha uçuşu (PC)</li>' + links
                extra=f'<h2>{escape(copy["PICKTITLE"])}</h2><p>{escape(copy["PICKS"])}</p><ul>{links}</ul><p>{escape(copy["SOURCE"])}</p>'
            if keys==("claude-opus-5-6",) and lang in OPUS56_SEARCH:
                example=next((e for e in games if e["slug"]=="tire-money"),None)
                if example:
                    heading,desc,opener,pick,controls,credit=OPUS56_SEARCH[lang]
                    market_label, market_summary, market_slugs = OPUS_MARKET_PICKS[lang]
                    local_games = {e["slug"]: e for e in games if has_gameplay_preview(e)}
                    local_picks = [local_games[slug] for slug in market_slugs if slug in local_games]
                    if len(local_picks) == len(market_slugs):
                        desc = market_summary
                        opener = market_summary
                    release_label=("Anthropic 发布说明（2026 年 12 月 21 日）" if lang=="zh-Hans" else "Anthropic release announcement (December 21, 2026)" if lang=="en" else "Anthropic · 2026-12-21")
                    extra=(f'<p><a href="https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6" '
                           f'target="_blank" rel="noopener noreferrer">{escape(release_label)}</a></p>'
                           f'<h2><a href="../games/tire-money/">{escape(pick)}</a></h2>'
                           f'<p>{escape(controls)}</p><p><a href="{escape(example["evidence_url"])}" '
                           f'target="_blank" rel="noopener noreferrer">{escape(credit)}</a></p>')
                    if len(local_picks) == len(market_slugs):
                        items = "".join(f'<li><a href="../games/{escape(e["slug"])}/">{escape(display_title(e, lang))}</a>: '
                                        f'{escape(DESCRIPTIONS.get(e["slug"], {}).get(lang, e["description"]))}</li>'
                                        for e in local_picks)
                        local_extra = f'<h2>{escape(market_label)}</h2><ul>{items}</ul>'
                        extra = local_extra + extra if lang in ("tr", "es", "ja") else extra + local_extra
            if origin: extra+=f'<p><a href="{escape(origin)}" target="_blank" rel="noopener noreferrer">{escape(tx["evidence"])}: {escape(name)}</a></p>'
            related=[(r,models[k]) for k in keys if (r:=model_route(k))!=route and r in exact]
            if any(key.startswith(("gemini-4-", "gpt-6-3-")) for key in keys):
                related.append((COMPARISON,COMPARE[lang]))
            if any(e["slug"] in RACE_SLUGS for e in games):
                related.append((RACE_ROUTE,RACE_COPY[lang][0]))
            if has_night and any(e["slug"] in NIGHT_SLUGS for e in games):
                related.append((NIGHT_ROUTE,NIGHT_COPY[lang][0]))
            if has_rock and any(e["slug"] in ROCK_SLUGS for e in games):
                related.append((ROCK_ROUTE,ROCK_COPY[lang][0]))
            for round_, round_games in editorial_rounds:
                if any(any(m in e["models"] for m in keys) for e in round_games):
                    related.append((route_for(round_), round_copy(round_, round_games, lang, models)[0]))
            if any(e["slug"] in seasonal_slugs for e in games):
                related.append((HOLIDAY_ROUTE, HOLIDAY_COPY[lang][0]))
            if model_pairs:
                related.insert(0, (PAIR_HUB, PAIR_COPY[lang][0]))
                related[1:1] = [(pair_route(pair), pair_name(pair, models)) for pair, rows in model_pairs.items()
                                if len(rows) >= MIN_ROUNDS and any(k in pair for k in keys)]
            pages.append(write_topic(base,out,prefix,lang,route,heading,desc,opener,extra,games,related,
                                     models,genres,template,render,structured,versions))
        compare=[parts[s] for s in COMPARED if s in parts]
        if len(compare)==len(COMPARED):
            pages.append(write_topic(base,out,prefix,lang,COMPARISON,COMPARE[lang],COMPARISON_NOTES[lang],COMPARISON_NOTES[lang],
                         "",compare,[(CHALLENGE_ROUTE,CHALLENGES[lang][0]),("gemini-4-games/","Google Gemini 4"),("gpt-6-3-astra-games/","GPT-6.3 Astra")]+pair_links_for(COMPARISON),
                         models,genres,template,render,structured,versions))
        racers=[parts[s] for s in RACE_SLUGS if s in parts]
        if len(racers)==len(RACE_SLUGS):
            raceheading,raceintro,requirements=RACE_COPY[lang]
            origin=f'<p>{escape(requirements)} · <a href="{RACE_SOURCE}" target="_blank" rel="noopener noreferrer">{escape(tx["evidence"])}: ViktorKav</a> · <a href="{LIGHT_MOBILE_URL}" target="_blank" rel="noopener noreferrer">Serra do Sol · Android WebGL 2</a></p>'
            pages.append(write_topic(base,out,prefix,lang,RACE_ROUTE,raceheading,raceintro,raceintro,origin,racers,
                [(CHALLENGE_ROUTE,CHALLENGES[lang][0]),("models/",tx["label"])]+pair_links_for(RACE_ROUTE),models,genres,template,render,structured,versions))
        links=[(PAIR_HUB,PAIR_COPY[lang][0]),(CHALLENGE_ROUTE,CHALLENGES[lang][0])]+[(r,n+" · "+str(len(g))) for r,n,g in directory_links]
        if seasonal_games:
            holiday_title, holiday_intro = HOLIDAY_COPY[lang]
            holiday_models = list(dict.fromkeys(m for e in seasonal_games for m in e["models"]))
            related = [(model_route(m), models[m]) for m in holiday_models]
            related.append(("models/", tx["label"]))
            holiday_round = next((r for r, _ in editorial_rounds if r["key"] == "christmas-express"), None)
            if holiday_round:
                related.insert(0, (route_for(holiday_round), title_for(holiday_round, lang)))
            pages.append(write_topic(base,out,prefix,lang,HOLIDAY_ROUTE,holiday_title,holiday_intro,holiday_intro,"",
                         seasonal_games,related,models,genres,template,render,structured,versions))
            links.insert(0, (HOLIDAY_ROUTE, holiday_title))
        if has_night:
            nightheading,nightintro=NIGHT_COPY[lang]
            origin=f'<p><a href="{NIGHT_SOURCE}" target="_blank" rel="noopener noreferrer">{escape(tx["evidence"])}: Ediz Ege Mercan</a></p>'
            pages.append(write_topic(base,out,prefix,lang,NIGHT_ROUTE,nightheading,nightintro,nightintro,origin,nights,
                [(CHALLENGE_ROUTE,CHALLENGES[lang][0]),("models/",tx["label"])]+pair_links_for(NIGHT_ROUTE),models,genres,template,render,structured,versions))
        if has_rock:
            heading, intro=ROCK_COPY[lang]
            origin=f'<p><a href="{ROCK_SOURCE}" target="_blank" rel="noopener noreferrer">{escape(tx["evidence"])}: GameSlop</a></p>'
            pages.append(write_topic(base,out,prefix,lang,ROCK_ROUTE,heading,intro,intro,origin,rocks,
                [(CHALLENGE_ROUTE,CHALLENGES[lang][0]),(model_route("gpt-6-3-astra"),models["gpt-6-3-astra"]),(model_route("claude-opus-5-6"),models["claude-opus-5-6"])]+pair_links_for(ROCK_ROUTE),
                models,genres,template,render,structured,versions))
        rounds = [
            (3, "rockfield-3d", ROCK_ROUTE, rocks, ROCK_SLUGS, "GameSlop", ROCK_COPY[lang][1]),
            (2, "nightshift", NIGHT_ROUTE, nights, NIGHT_SLUGS, "Ediz Ege Mercan", NIGHT_COPY[lang][1]),
            (0, "tower-defense", COMPARISON, compare, COMPARED, "Adam Holter", COMPARISON_NOTES[lang]),
            (1, "racing", RACE_ROUTE, racers, RACE_SLUGS, "ViktorKav", RACE_COPY[lang][1]+" "+RACE_COPY[lang][2]),
        ]
        for round_, round_games in editorial_rounds:
            new_route=route_for(round_)
            heading, intro=round_copy(round_, round_games, lang, models)
            source=(f'<p><a href="{escape(round_["source"])}" target="_blank" rel="noopener noreferrer">'
                    f'{escape(tx["evidence"])}: {escape(round_["creator"])}</a></p>')
            # Original social posts may be inaccessible in some regions.
            # Link creator-authored guides as additionally available references.
            guide_links = dict((e["guide_url"],display_title(e,lang)) for e in round_games if e.get("guide_url"))
            if guide_links:
                source += '<p>' + " · ".join(f'<a href="{escape(url)}" target="_blank" rel="noopener noreferrer">{escape(tx["evidence"])}: {escape(label)}</a>' for url,label in guide_links.items()) + '</p>'
            model_ids=list(dict.fromkeys(m for game in round_games for m in game["models"]))
            related=[(CHALLENGE_ROUTE,CHALLENGES[lang][0])]+[(model_route(m),models[m]) for m in model_ids]+pair_links_for(new_route)
            pages.append(write_topic(base,out,prefix,lang,new_route,heading,intro,intro,source,round_games,related,
                         models,genres,template,render,structured,versions))
            rounds.append((-1,round_["key"],new_route,round_games,round_["slugs"],round_["creator"],intro))
        pages.append(write_challenge_column(base,out,prefix,lang,rounds,models,genres,template,render,structured,versions))
        if model_pairs:
            pages.extend(write_model_pairs(base,out,prefix,lang,model_pairs,rounds,models,genres,template,render,structured,versions))
        pages.append(write_topic(base,out,prefix,lang,"models/",tx["label"],tx["intro"],tx["intro"],"",[],links,
                                 models,genres,template,render,structured,versions))
    return pages


def topic_game_card(e, lang, root, assets, models, genres, *, challenge=False):
    d=MESSAGES[lang]; tx=TEXT[lang]
    title=display_title(e, lang); name=escape(title); slug=e["slug"]; detail=f"{root}games/{slug}/"
    desc=DESCRIPTIONS.get(slug,{}).get(lang,e["description"])
    model=" · ".join(models[m] for m in e["models"])
    devices=set(e.get("devices",[]))
    support=d[{frozenset({"pc"}):"devicePC",frozenset({"mobile"}):"deviceMobile",frozenset({"pc","mobile"}):"deviceBoth"}.get(frozenset(devices),"deviceUnknown")]
    typ=d.get("genre_"+e["genre"],genres[e["genre"]])
    image_ok = has_gameplay_preview(e) if challenge else e.get("preview_source")
    img=f'<img src="{assets}previews/{slug}.webp" width="480" height="270" loading="lazy" alt="">' if image_ok else ""
    mobile = f'<a class="btn" href="{escape(e["mobile_url"])}" target="_blank" rel="noopener noreferrer">{escape(d["deviceMobile"])}</a>' if e.get("mobile_url") else ""
    play_marker = f' data-challenge-play="{slug}"' if challenge else ""
    variant = f' · <bdi>{escape(e["launch_variant"])}</bdi>' if e.get("launch_variant") else ""
    return (f'<article class="topic-card">{img}<div class="topic-copy"><h3><a href="{detail}" target="_blank" rel="noopener">{name}</a></h3><p>{escape(desc)}</p>'
                 f'<p class="topic-credit"><bdi>{escape(model)}</bdi> · {escape(typ)} · {escape(support)} · <bdi>{escape(e["creator"])}</bdi></p>'
                 f'<div class="topic-links"><a class="btn primary"{play_marker} href="{escape(e["url"])}" target="_blank" rel="noopener noreferrer">{escape(d["play"])}{variant}</a>{mobile}'
                 f'<a href="{escape(e["evidence_url"])}" target="_blank" rel="noopener noreferrer">{escape(tx["evidence"])}</a></div></div></article>')

def write_topic(base,out,prefix,lang,route,heading,description,intro,extra,entries,related,models,genres,template,render,structured,versions):
    d=MESSAGES[lang]; tx=TEXT[lang]
    root="../"*route.count("/")
    assets="../"*(prefix+route).count("/")
    is_round = route in (COMPARISON,RACE_ROUTE,NIGHT_ROUTE,ROCK_ROUTE) or any(route_for(r)==route for r in EDITORIAL_ROUNDS)
    cards=[]; items=[]
    for i,e in enumerate(entries,1):
        cards.append(topic_game_card(e,lang,root,assets,models,genres,challenge=is_round))
        items.append({"@type":"ListItem","position":i,"name":display_title(e,lang),"url":base+prefix+f'games/{e["slug"]}/'})
    if not cards:
        items=[{"@type":"ListItem","position":i,"name":n,"url":base+prefix+r} for i,(r,n) in enumerate(related,1)]
    mark=''.join(f'<a class="btn" href="{escape(root+r)}">{escape(n)}</a>' for r,n in related)
    prompts=prompt_section(entries,lang,root)
    if prompts:
        mark+=f'<a class="btn" href="#creator-prompts">{escape(LABELS[lang][1])} ({len(prompt_entries(entries))})</a>'
    schema=structured({"@type":"CollectionPage","url":base+prefix+route,"inLanguage":lang,"name":heading,
                       "mainEntity":{"@type":"ItemList","itemListElement":items}})
    loc=base+prefix+route
    section = "challenges" if is_round else "seasonal" if route==HOLIDAY_ROUTE else "models"
    current = "page" if route=="models/" else "location"
    candidates = sorted(entries, key=lambda entry: entry["slug"] != "tire-money") if route == model_route("claude-opus-5-6") else entries
    if route == HOLIDAY_ROUTE:
        # Route-local static theme: no additional JS, external asset, or global layout change.
        template=template.replace("</head>",'<link rel="stylesheet" href="{{ASSETS}}christmas-theme.css?v={{CHRISTMASVER}}"></head>',1)
        template=template.replace("<body>",'<body data-topic-theme="christmas">',1)
        template=template.replace('<h1>{{HEADING}}</h1><p class="topic-intro">{{INTRO}}</p>',
                                  '<section class="seasonal-hero" aria-labelledby="seasonal-title"><h1 id="seasonal-title">{{HEADING}}</h1><p class="topic-intro">{{INTRO}}</p></section>',1)
    page=render(template,**meta(base,route,lang,heading+" | Game Shelf",description),
                HEADER=site_header(root,assets,versions["MARKVER"],section,current,lang=lang,seasonal=versions["SEASONAL_NAV"]),
                ASSETS=assets, ROOT=root, HEADING=escape(heading), INTRO=escape(intro), EXTRA=extra,
                SOCIAL=collection_social(base,heading+" | Game Shelf",description,candidates,display_title,lang),
                TOPICLINKS=mark, CARDS="".join(cards), PROMPTSSECTION=prompts, SCHEMA=schema, **versions)
    dest=out/prefix/route
    dest.mkdir(parents=True,exist_ok=True)
    (dest/"index.html").write_text(apply_static(page,lang))
    return loc


def compare_view_switch(lang, active):
    """Real static links keep the two views accessible, shareable and crawlable."""
    game, model, _ = VIEW_COPY[lang]
    links = [(CHALLENGE_ROUTE, game, "game"), (PAIR_HUB, model, "model")]
    body = "".join(
        f'<a href="../{route}" data-compare-view="{view}"' +
        (' aria-current="page"' if active == view else '') +
        f'>{escape(label)}</a>' for route,label,view in links)
    return f'<nav class="compare-view-switch" aria-label="{escape(CHALLENGES[lang][0])}">{body}</nav>'


def compare_preview(entries, lang, assets, models, destination, name, *, caption=None):
    """Two actual gameplay screenshots; their primary models are labeled."""
    shots = "".join(
        f'<span class="compare-shot" data-preview-model="{escape(e["models"][0])}">'
        f'<img src="{assets}previews/{escape(e["slug"])}.webp" width="480" height="270" loading="lazy" alt="{escape(display_title(e,lang))}">'
        f'<span class="compare-shot-label"><bdi>{escape(models[e["models"][0]])}</bdi></span></span>'
        for e in entries[:2])
    title = f'<span class="compare-preview-caption">{escape(caption)}</span>' if caption else ""
    return f'<a class="challenge-index-preview" href="{escape(destination)}" aria-label="{escape(name)}">{shots}{title}</a>'


def paired_screenshots(pair, rows):
    # Both images must come from the SAME verified round, in model-label order.
    for route, entries, _ in rows:
        chosen = [next((e for e in entries if e["models"][0] == m and has_gameplay_preview(e)), None) for m in pair]
        if all(chosen):
            return route, chosen
    raise ValueError(f"Missing a real paired gameplay preview for {pair}")


def write_challenge_column(base,out,prefix,lang,rounds,models,genres,template,render,structured,versions):
    title,intro,disclosure,names,builds = CHALLENGES[lang]
    root = "../"
    assets = "../" * (prefix+CHALLENGE_ROUTE).count("/")
    sections,items,jumps = [],[],[]
    for index,anchor,route,games,required,creator,summary in rounds:
        if not games or len(games)!=len(required):
            continue
        registered=next((r for r in EDITORIAL_ROUNDS if route_for(r)==route),None)
        name = round_copy(registered, games, lang, models)[0] if registered else ROCK_COPY[lang][0] if route==ROCK_ROUTE else names[index]
        section_id = f"round-{anchor}"
        # Index is a compact directory, not a nested collection of full rounds.
        # Keep stable fragment IDs for saved links and expose the independent
        # round as a normal crawlable destination.
        destination = root + route
        details_title = ROUND_DETAILS[lang]
        preview = compare_preview([e for e in games if has_gameplay_preview(e)],lang,assets,models,destination,name)
        ids = list(dict.fromkeys(e["models"][0] for e in games if e.get("models")))
        badges = "".join(f'<span class="challenge-model-badge"><bdi>{escape(models[m])}</bdi></span>' for m in ids)
        card_name=title_for(registered,lang) if registered else name
        sections.append(
            f'<article class="challenge-index-card" id="{section_id}" aria-labelledby="{section_id}-title">'
            + preview +
            f'<div class="challenge-index-copy"><h2 id="{section_id}-title"><a href="{destination}">{escape(card_name)}</a></h2>'
            f'<div class="challenge-models">{badges}</div>'
            f'<p class="challenge-index-credit"><bdi>{escape(creator)}</bdi> · {escape(builds.format(n=len(games)))}</p>'
            f'<a class="btn primary" href="{destination}">{escape(details_title)}</a></div></article>')
        items.append({"@type":"ListItem","position":len(items)+1,"name":name,"url":base+prefix+route})
    location=base+prefix+CHALLENGE_ROUTE
    schema=structured({"@type":"CollectionPage","url":location,"inLanguage":lang,"name":title,
                       "mainEntity":{"@type":"ItemList","itemListElement":items}})
    search_description = intro + (" " + " · ".join(item["name"] for item in items[:4]) if items else "")
    html=render(template,**meta(base,CHALLENGE_ROUTE,lang,SEARCH_TITLES[lang]+" | Game Shelf",search_description),
                HEADER=site_header(root,assets,versions["MARKVER"],"challenges",lang=lang,seasonal=versions["SEASONAL_NAV"]),
                ASSETS=assets,ROOT=root,HEADING=escape(title),INTRO=escape(intro),
                EXTRA=compare_view_switch(lang,"game")+f'<p class="challenge-note">{escape(disclosure)}</p>',TOPICLINKS="",
                CARDS="".join(sections),PROMPTSSECTION="",SCHEMA=schema,
                SOCIAL=collection_social(base,SEARCH_TITLES[lang]+" | Game Shelf",search_description,
                                         [entry for group in rounds for entry in group[3]], display_title,lang), **versions)
    dest=out/prefix/CHALLENGE_ROUTE
    dest.mkdir(parents=True,exist_ok=True)
    (dest/"index.html").write_text(apply_static(html,lang))
    return location



def pair_name(pair, models):
    return " vs ".join(models[m] for m in pair)


def write_model_pairs(base,out,prefix,lang,pairs,rounds,models,genres,template,render,structured,versions):
    title,intro,count_label,open_label,view_label,cross_label=PAIR_COPY[lang]
    disclosure=CHALLENGES[lang][2]
    root="../"
    assets="../"*(prefix+PAIR_HUB).count("/")
    names={}
    for index,anchor,route,games,required,creator,summary in rounds:
        registered=next((r for r in EDITORIAL_ROUNDS if route_for(r)==route),None)
        names[route]=title_for(registered,lang) if registered else ROCK_COPY[lang][0].split(" · ")[0] if route==ROCK_ROUTE else CHALLENGES[lang][3][index]

    def emit(route, heading, desc, extra, links, cards, items, entries, *, display_heading=None, visible_intro=None):
        loc=base+prefix+route
        schema=structured({"@type":"CollectionPage","url":loc,"inLanguage":lang,"name":heading,
                           "mainEntity":{"@type":"ItemList","itemListElement":[{"@type":"ListItem","position":i,"name":n,"url":base+prefix+r} for i,(r,n) in enumerate(items,1)]}})
        html=render(template,**meta(base,route,lang,heading+" | Game Shelf",desc),
                    HEADER=site_header(root,assets,versions["MARKVER"],"challenges","location",lang=lang,seasonal=versions["SEASONAL_NAV"]),
                    ASSETS=assets,ROOT=root,HEADING=escape(display_heading or heading),INTRO=escape(visible_intro or desc),EXTRA=extra,
                    TOPICLINKS="".join(f'<a class="btn" href="{root+r}">{escape(n)}</a>' for r,n in links),
                    CARDS=cards,PROMPTSSECTION="",SCHEMA=schema,
                    SOCIAL=collection_social(base,heading+" | Game Shelf",desc,entries,display_title,lang),**versions)
        dest=out/prefix/route
        dest.mkdir(parents=True,exist_ok=True)
        (dest/"index.html").write_text(apply_static(html,lang))
        return loc

    pages=[]; directory=[]; items=[]; previews=[]
    for pair, rows in pairs.items():
        label=pair_name(pair,models)
        route=destination(pair,rows)
        long=len(rows)>=MIN_ROUNDS
        count=count_label.format(n=len(rows))
        teasers=" · ".join(names[r] for r,_,_ in rows)
        # A pair represented by one challenge links directly to that canonical round.
        preview_round, preview_entries=paired_screenshots(pair,rows)
        preview=compare_preview(preview_entries,lang,assets,models,root+route,label,caption=names[preview_round])
        previews.extend(preview_entries)
        directory.append(f'<article class="challenge-index-card model-pair-card" data-model-pair="{escape(" ".join(pair))}" data-preview-round="{escape(preview_round)}">'
                         + preview +
                         f'<div class="challenge-index-copy"><h2><a href="{root+route}"><bdi>{escape(label)}</bdi></a></h2>'
                         f'<p class="challenge-index-credit">{escape(count)}</p><p>{escape(teasers)}</p>'
                         f'<a class="btn primary" href="{root+route}">{escape(view_label if long else ROUND_DETAILS[lang])}</a></div></article>')
        items.append((route,label))
        if not long:
            continue
        sections=[]; all_entries=[]
        for round_route, entries, mode in rows:
            all_entries.extend(entries)
            label_round=names[round_route]
            note=f'<p class="challenge-note">{escape(open_label)} · {escape(CHALLENGES[lang][2])}</p>' if mode=="open" else ""
            cards="".join(topic_game_card(e,lang,root,assets,models,genres,challenge=True) for e in entries)
            sections.append(f'<section class="challenge-group" data-pair-round="{escape(round_route)}"><div class="challenge-group-title"><h2><a href="{root+round_route}">{escape(label_round)}</a></h2></div>{note}<div class="challenge-game-grid">{cards}</div><p class="challenge-details"><a href="{root+round_route}">{escape(ROUND_DETAILS[lang])}</a></p></section>')
        description=f'{label} · {count}. {intro}'
        pages.append(emit(route,f'{label} · {cross_label}',description,f'<p class="challenge-note">{escape(disclosure)}</p>',
                          [(PAIR_HUB,title),(CHALLENGE_ROUTE,CHALLENGES[lang][0])]+[(model_route(m),models[m]) for m in pair],
                          "".join(sections),[(r,names[r]) for r,_,_ in rows],all_entries))
    _, _, hub_intro = VIEW_COPY[lang]
    search_desc = hub_intro + " " + " · ".join(pair_name(pair,models) for pair in list(pairs)[:3])
    pages.append(emit(PAIR_HUB,title+" · "+CHALLENGES[lang][0],search_desc,compare_view_switch(lang,"model")+f'<p class="challenge-note">{escape(disclosure)}</p>',
                      [],"".join(directory),items,previews,display_heading=CHALLENGES[lang][0],visible_intro=hub_intro))
    return pages
