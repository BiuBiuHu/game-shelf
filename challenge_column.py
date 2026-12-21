"""Language-localized introduction and editorial labels for the same-brief column."""

ROUTE = "same-brief-challenges/"
ROWS = """
en|Same-Brief Challenges|One game brief, different AI takes. Play the original builds and compare how they feel.|These editorial rounds link to the authors’ builds. Tools and settings can differ; this is not a model leaderboard.|Build a town, hold the line|Take the wheel|Midnight traffic|{n} builds
zh-Hans|同题比赛|给 AI 同一道游戏题，看看不同模型把它做成了什么。直接试玩原版，对比玩法和手感。|每期保留原作者和试玩入口。工具和设置可能不同，不把作品对比当作模型跑分。|建城与塔防|小车赛道对决|NIGHTSHIFT 夜间高速|{n} 个版本
zh-Hant|同題比賽|給 AI 同一道遊戲題，看看不同模型把它做成了什麼。直接試玩原版，比較玩法和手感。|每期保留原作者和試玩入口。工具和設定可能不同，不把作品對比當成模型評分。|建城與塔防|小車賽道對決|NIGHTSHIFT 夜間高速|{n} 個版本
es|Retos con el mismo encargo|Un mismo encargo, distintas versiones de IA. Juega a los originales y compara sus mecánicas.|Cada ronda enlaza a los originales. Las herramientas y los ajustes pueden variar; no es un ranking de modelos.|Construcción y defensa|En la pista|NIGHTSHIFT: tráfico nocturno|{n} versiones
pt|Desafios com o mesmo tema|Um mesmo desafio, diferentes versões feitas com IA. Jogue os originais e compare como cada um funciona.|Cada rodada leva aos jogos dos autores. Ferramentas e ajustes podem variar; não é um ranking de modelos.|Construção e defesa|Disputa na pista|NIGHTSHIFT: trânsito à noite|{n} versões
fr|Défis sur un même sujet|Un même sujet, des jeux différents. Essayez les versions originales et comparez les sensations.|Chaque manche renvoie aux jeux des auteurs. Outils et réglages peuvent varier : ce n’est pas un classement.|Construction et défense|Duel sur circuit|NIGHTSHIFT : circulation de nuit|{n} versions
de|Spiele zur gleichen Aufgabe|Eine Aufgabe, verschiedene KI-Umsetzungen. Spiele die Originale und vergleiche das Spielgefühl.|Jede Runde verweist auf die Originale. Werkzeuge und Einstellungen können sich unterscheiden; es ist keine Rangliste.|Aufbau und Verteidigung|Rennen auf der Strecke|NIGHTSHIFT: Nachtverkehr|{n} Versionen
ja|同じお題でゲーム対決|一つのお題を異なるAIがゲームに。オリジナル版を遊んで、操作感やルールを比べよう。|各回は作者の公開版へリンクします。ツールや設定は異なる場合があり、モデルの順位付けではありません。|街づくりと防衛|サーキット対決|NIGHTSHIFT：夜の高速道路|{n} バージョン
ko|같은 주제 게임 대결|한 가지 게임 주제를 여러 AI가 다르게 구현했습니다. 원본을 플레이하고 조작감과 규칙을 비교하세요.|각 라운드는 제작자의 원본으로 연결됩니다. 도구와 설정이 다를 수 있으며, 모델 순위표가 아닙니다.|마을 건설과 방어|서킷 대결|NIGHTSHIFT: 야간 고속도로|버전 {n}개
ar|تحديات بالمهمة نفسها|مهمة واحدة وألعاب مختلفة بالذكاء الاصطناعي. العب النسخ الأصلية وقارن أسلوب اللعب.|تؤدي كل جولة إلى ألعاب أصحابها. قد تختلف الأدوات والإعدادات؛ هذه ليست لوحة ترتيب للنماذج.|بناء المدن والدفاع|سباق على الحلبة|NIGHTSHIFT: حركة المرور ليلًا|{n} نسخ
hi|एक ही विषय की गेम चुनौतियाँ|एक ही गेम का विषय, अलग-अलग एआई की रचनाएँ। मूल गेम खेलें और उनका अनुभव तुलना करें।|हर राउंड में निर्माताओं के मूल गेम हैं। टूल और सेटिंग अलग हो सकती हैं; यह मॉडल रैंकिंग नहीं है।|शहर बनाना और रक्षा|रेस ट्रैक की चुनौती|NIGHTSHIFT: रात का ट्रैफ़िक|{n} संस्करण
id|Tantangan dengan Brief yang Sama|Satu brief, berbagai versi buatan AI. Mainkan versi asli dan bandingkan cara bermainnya.|Setiap babak menautkan karya asli. Alat dan setelan bisa berbeda; ini bukan peringkat model.|Bangun dan pertahankan kota|Balapan di sirkuit|NIGHTSHIFT: lalu lintas malam|{n} versi
ru|Игры по одному заданию|Одно задание, разные игры от ИИ. Попробуйте оригиналы и сравните игровой процесс.|Каждый раунд ведёт к играм авторов. Инструменты и настройки могут различаться; это не рейтинг моделей.|Строительство и оборона|Гонки на трассе|NIGHTSHIFT: ночной трафик|Версии: {n}
it|Sfide sullo stesso tema|Un solo tema, giochi diversi fatti con l’IA. Prova gli originali e confronta come si giocano.|Ogni sfida rimanda ai giochi originali. Strumenti e impostazioni possono cambiare: non è una classifica.|Costruzione e difesa|Sfida in pista|NIGHTSHIFT: traffico notturno|{n} versioni
tr|Aynı Görevle Oyun Yarışları|Bir oyun görevi, farklı yapay zekâ yorumları. Orijinal oyunları oynayıp deneyimleri karşılaştır.|Her tur yapımcıların orijinal oyunlarına gider. Araçlar ve ayarlar farklı olabilir; bu bir model sıralaması değildir.|Kasaba kur ve savun|Pistte karşılaşma|NIGHTSHIFT: gece trafiği|{n} sürüm
"""
COPY = {}
for row in ROWS.strip().splitlines():
    locale, label, intro, disclosure, towers, racing, nights, builds = row.split("|")
    COPY[locale] = (label, intro, disclosure, (towers, racing, nights), builds)

ROUND_DETAILS = {
    "en": "Round details", "zh-Hans": "本期详情", "zh-Hant": "本期詳情",
    "es": "Detalles del reto", "pt": "Detalhes do desafio", "fr": "Détails du défi",
    "de": "Details zur Runde", "ja": "対決の詳細", "ko": "라운드 자세히",
    "ar": "تفاصيل الجولة", "hi": "इस राउंड की जानकारी", "id": "Detail tantangan",
    "ru": "Подробнее о раунде", "it": "Dettagli della sfida", "tr": "Turun ayrıntıları",
}

# Search titles clarify that the column contains playable games, not an AI leaderboard.
SEARCH_TITLES = {
    "en": "Same-Brief AI Game Challenges: Play and Compare",
    "zh-Hans": "AI 游戏同题比赛：在线试玩与模型对比",
    "zh-Hant": "AI 遊戲同題比賽：線上試玩與模型比較",
    "es": "Juegos de IA con el mismo encargo: juega y compara",
    "pt": "Jogos de IA com o mesmo desafio: jogue e compare",
    "fr": "Jeux créés par IA sur un même sujet : jouer et comparer",
    "de": "KI-Spiele zur gleichen Aufgabe: spielen und vergleichen",
    "ja": "AIゲーム同題対決：ブラウザーで遊んで比較",
    "ko": "AI 게임 같은 주제 대결: 플레이하고 비교하기",
    "ar": "ألعاب ذكاء اصطناعي بالمهمة نفسها: العب وقارن",
    "hi": "एक ही विषय पर एआई गेम: खेलें और तुलना करें",
    "id": "Game AI dengan brief yang sama: mainkan dan bandingkan",
    "ru": "ИИ-игры по одному заданию: играйте и сравнивайте",
    "it": "Giochi IA sullo stesso tema: gioca e confronta",
    "tr": "Aynı görevle yapılan yapay zekâ oyunları: oyna ve karşılaştır",
}
