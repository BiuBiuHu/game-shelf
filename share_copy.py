"""Compact, locale-specific homepage link preview copy."""

HOME_SHARE = {
    "en": ("AI-made games. Click to play.", "Drift, solve puzzles and explore worlds built with AI. Play right in your browser, no download needed."),
    "zh-Hans": ("AI 游戏，点开就能玩", "想漂移、解谜还是探险？看看不同 AI 模型做出了什么，打开浏览器直接试玩，不用下载。"),
    "zh-Hant": ("AI 遊戲，點開就能玩", "想甩尾、解謎還是探險？看看不同 AI 模型做出了什麼，用瀏覽器直接試玩，不用下載。"),
    "es": ("Juegos hechos con IA, listos para jugar", "Derrapa, resuelve puzles y explora mundos hechos con IA. Juega en tu navegador sin descargar nada."),
    "pt": ("Jogos feitos com IA: clique e jogue", "Faça drift, resolva enigmas e explore mundos criados com IA. Jogue direto no navegador, sem baixar nada."),
    "fr": ("Des jeux créés par IA, à jouer en un clic", "Dérapages, énigmes et mondes à explorer : jouez directement dans votre navigateur, sans téléchargement."),
    "de": ("KI-Spiele zum Sofortspielen", "Drifte, löse Rätsel und entdecke Welten aus KI-Hand. Spiel direkt im Browser, ganz ohne Download."),
    "ja": ("AIが作ったゲームを今すぐ遊ぼう", "ドリフト、パズル、冒険。AIモデルが作ったゲームをダウンロード不要でブラウザから遊べます。"),
    "ko": ("AI가 만든 게임, 클릭하고 바로 플레이", "드리프트, 퍼즐, 모험까지. AI가 만든 게임을 다운로드 없이 브라우저에서 바로 즐겨 보세요."),
    "ar": ("ألعاب صنعها الذكاء الاصطناعي، العب الآن", "جرّب الانجراف وحل الألغاز واستكشف عوالم جديدة. العب مباشرةً في المتصفح بلا تنزيل."),
    "hi": ("AI के बनाए गेम, क्लिक करें और खेलें", "ड्रिफ्ट करें, पहेलियाँ सुलझाएँ और नई दुनिया खोजें। बिना डाउनलोड किए सीधे ब्राउज़र में खेलें।"),
    "id": ("Game buatan AI, klik dan langsung main", "Coba drifting, pecahkan teka-teki, dan jelajahi dunia baru. Main langsung di browser tanpa unduhan."),
    "ru": ("Игры от ИИ, в которые можно сыграть сразу", "Дрифт, загадки и приключения: играйте в браузере, ничего не скачивая."),
    "it": ("Giochi creati con l’IA, pronti da giocare", "Derapa, risolvi enigmi ed esplora nuovi mondi. Gioca nel browser senza scaricare nulla."),
    "tr": ("Yapay zekâyla yapılan oyunlar, hemen oyna", "Drift yap, bulmaca çöz ve yeni dünyaları keşfet. İndirme gerekmeden tarayıcıda oyna."),
}

# Separate card copy from search metadata, editorial description and attribution.
TIRE_SHARE = dict(row.split("|", 1) for row in """en|A racing drift game made with Claude Opus 5.6. Slide around three roundabouts and pull the handbrake in a container yard.
zh-Hans|Claude Opus 5.6 制作的赛车漂移游戏。驾车穿过三个环岛，在集装箱场练习手刹甩尾。
zh-Hant|Claude Opus 5.6 製作的賽車甩尾遊戲。開過三座圓環，在貨櫃場練習手煞車甩尾。
es|Juego de derrapes hecho con Claude Opus 5.6. Cruza tres rotondas y derrapa con el freno de mano en un patio de contenedores.
pt|Jogo de drift feito com Claude Opus 5.6. Cruze três rotatórias e use o freio de mão em um pátio de contêineres.
fr|Jeu de drift créé avec Claude Opus 5.6. Enchaînez trois ronds-points et dérapez au frein à main dans un parc à conteneurs.
de|Driftspiel mit Claude Opus 5.6. Fahre durch drei Kreisverkehre und drifte mit der Handbremse über einen Containerplatz.
ja|Claude Opus 5.6 で作られたドリフトゲーム。3つのラウンドアバウトを抜け、コンテナヤードでハンドブレーキを引こう。
ko|Claude Opus 5.6으로 만든 드리프트 게임. 회전교차로 세 곳을 지나 컨테이너 야적장에서 핸드브레이크로 드리프트하세요.
ar|لعبة سباق وانجراف صُنعت باستخدام Claude Opus 5.6. اعبر ثلاثة دوارات واستخدم فرامل اليد في ساحة الحاويات.
hi|Claude Opus 5.6 से बना ड्रिफ़्ट रेसिंग गेम। तीन गोलचक्कर पार करें और कंटेनर यार्ड में हैंडब्रेक से ड्रिफ़्ट करें।
id|Game drifting buatan Claude Opus 5.6. Lewati tiga bundaran dan gunakan rem tangan di lapangan kontainer.
ru|Дрифт-игра, созданная с Claude Opus 5.6. Пройдите три кольцевые развязки и дрифтуйте с ручником на контейнерной площадке.
it|Gioco di derapate creato con Claude Opus 5.6. Attraversa tre rotonde e usa il freno a mano nel piazzale dei container.
tr|Claude Opus 5.6 ile yapılan bir drift oyunu. Üç dönel kavşağı geç ve konteyner sahasında el freniyle drift yap.""".splitlines())

# Authorless alternatives for editorial copy that otherwise includes a credit.
CREDIT_FREE = {
    "rockfield-3d": {"en": "Pilot a ship, break apart asteroids and dodge the debris to reach the next wave."},
    "saltline": {"en": "Explore a rain-soaked container port in a first-person browser action demo."},
    "emberwatch": {"en": "Build a small illustrated kingdom. Place towers and lead a hero to defend it at night."},
    "christmas-express-helium": {
        "en": "Choose gift cars, cross an icy viaduct and brake inside the station zone.",
        "zh-Hans": "选好礼物车厢，驾驶列车穿过冰雪高架桥，再在车站标记区停稳。",
        "zh-Hant": "選好禮物車廂，駕駛列車穿過冰雪高架橋，再在車站標記區停穩。",
        "es": "Elige vagones con regalos, cruza un viaducto helado y frena en la zona de la estación.",
        "pt": "Escolha vagões com presentes, atravesse um viaduto gelado e freie dentro da estação.",
    },
}


def game_share_description(entry, lang, models):
    if entry["slug"] == "tire-money":
        return TIRE_SHARE.get(lang, TIRE_SHARE["en"])
    desc = entry["description"]
    name = entry["creator"].casefold()
    credit_free = CREDIT_FREE.get(entry["slug"], {})
    if name in desc.casefold() and credit_free:
        desc = credit_free.get(lang, credit_free["en"])
    labels = [models[key] for key in entry.get("models", [])]
    if labels and not any(label.casefold() in desc.casefold() for label in labels):
        desc = " / ".join(labels) + " · " + desc
    return desc
