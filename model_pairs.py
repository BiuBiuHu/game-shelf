"""Cross-index verified challenge rounds by unordered *primary* model pair."""
from itertools import combinations

ROUTE = 'model-comparisons/'
MIN_ROUNDS = 2
COPY = {}
for row in '''en|AI model comparisons|Compare two AI models across shared game challenges. Play their original builds side by side.|{n} shared challenges|Open-ended brief|View comparison|Compare across games
zh-Hans|AI 模型对比|选择两个 AI 模型，横向对比它们完成多个游戏题目的效果，直接试玩原版。|{n} 个共同题目|开放创作题|查看对比|跨游戏模型对比
zh-Hant|AI 模型比較|選擇兩個 AI 模型，橫向比較它們完成多個遊戲題目的效果，直接試玩原版。|{n} 個共同題目|開放創作題|查看比較|跨遊戲模型比較
es|Comparaciones de modelos de IA|Compara dos modelos en retos de juegos compartidos y prueba sus versiones originales.|{n} retos compartidos|Encargo abierto|Ver comparación|Comparar entre juegos
pt|Comparações de modelos de IA|Compare dois modelos em desafios de jogos em comum e jogue as versões originais.|{n} desafios em comum|Desafio aberto|Ver comparação|Comparar entre jogos
fr|Comparaisons de modèles d’IA|Comparez deux modèles sur des défis de jeu communs et essayez les versions originales.|{n} défis communs|Consigne ouverte|Voir la comparaison|Comparer plusieurs jeux
de|KI-Modellvergleiche|Vergleiche zwei Modelle bei gemeinsamen Spielaufgaben und spiele die Originalversionen.|{n} gemeinsame Aufgaben|Offene Aufgabe|Vergleich ansehen|Spieleübergreifender Vergleich
ja|AIモデル比較|二つのAIモデルを複数の共通ゲーム課題で比較し、オリジナル版を遊べます。|共通課題{n}件|自由課題|比較を見る|ゲーム横断で比較
ko|AI 모델 비교|두 AI 모델의 공통 게임 과제를 비교하고 원본 버전을 플레이하세요.|공통 과제 {n}개|자유 과제|비교 보기|여러 게임 비교
ar|مقارنات نماذج الذكاء الاصطناعي|قارن نموذجين عبر تحديات ألعاب مشتركة والعب النسخ الأصلية.|{n} تحديات مشتركة|مهمة مفتوحة|عرض المقارنة|مقارنة عبر الألعاب
hi|एआई मॉडल की तुलना|दो मॉडलों के साझा गेम विषयों की तुलना करें और मूल संस्करण खेलें।|{n} साझा चुनौतियाँ|खुला विषय|तुलना देखें|कई गेम की तुलना
id|Perbandingan model AI|Bandingkan dua model pada tantangan game yang sama dan mainkan versi aslinya.|{n} tantangan bersama|Brief terbuka|Lihat perbandingan|Bandingkan lintas game
ru|Сравнение моделей ИИ|Сравнивайте две модели на общих игровых заданиях и играйте в оригинальные версии.|Общих заданий: {n}|Открытая задача|Смотреть сравнение|Сравнение по разным играм
it|Confronti tra modelli IA|Confronta due modelli su sfide di gioco comuni e prova le versioni originali.|{n} sfide comuni|Compito aperto|Vedi confronto|Confronta più giochi
tr|Yapay zekâ model karşılaştırmaları|İki modeli ortak oyun görevlerinde karşılaştır ve orijinal sürümleri oyna.|{n} ortak görev|Açık uçlu görev|Karşılaştırmayı gör|Oyunlar arası karşılaştırma'''.splitlines():
    lang, *labels = row.split('|')
    COPY[lang] = labels


def pair_route(pair):
    return '-vs-'.join(sorted(pair)) + '-game-comparison/'


def pairs_from_rounds(rounds):
    """Only verified distinct main models; never count secondary models or a round twice.

    Each input is (route, games, mode). Retain all versions by a given primary
    model if a round publishes more than one, rather than invent a winner.
    """
    pairs = {}
    for route, games, mode in rounds:
        groups = {}
        for game in games:
            if game.get('models'):
                groups.setdefault(game['models'][0], []).append(game)
        for pair in combinations(sorted(groups), 2):
            pairs.setdefault(pair, {})[route] = (route, tuple(groups[pair[0]] + groups[pair[1]]), mode)
    return dict(sorted(((pair, tuple(rows.values())) for pair, rows in pairs.items()),
                       key=lambda item: (-len(item[1]), item[0])))


def destination(pair, rounds):
    return pair_route(pair) if len(rounds) >= MIN_ROUNDS else rounds[0][0]


# Localized controls shared by the two crawlable directory views.
VIEW_COPY = {}
for line in """en|Compare by game|Compare by model|Browse by model pair and compare their real gameplay across common challenges.
zh-Hans|按游戏|按模型|按模型组合浏览，对比它们完成多道游戏题目的真实效果。
zh-Hant|按遊戲|按模型|按模型組合瀏覽，比較它們完成多道遊戲題目的真實效果。
es|Por juego|Por modelo|Explora parejas de modelos y compara sus juegos reales en retos comunes.
pt|Por jogo|Por modelo|Explore pares de modelos e compare seus jogos reais em desafios comuns.
fr|Par jeu|Par modèle|Explorez les paires de modèles et comparez leurs jeux sur des défis communs.
de|Nach Spiel|Nach Modell|Entdecke Modellpaare und vergleiche ihre echten Spiele zu gemeinsamen Aufgaben.
ja|ゲーム別|モデル別|モデルの組み合わせから、共通課題で作った実際のゲームを比較できます。
ko|게임별|모델별|모델 조합을 찾아 공통 과제에서 만든 실제 게임을 비교하세요.
ar|حسب اللعبة|حسب النموذج|تصفح أزواج النماذج وقارن ألعابها الفعلية عبر تحديات مشتركة.
hi|गेम के अनुसार|मॉडल के अनुसार|मॉडल के जोड़े देखें और साझा चुनौतियों में उनके वास्तविक गेम की तुलना करें।
id|Menurut game|Menurut model|Jelajahi pasangan model dan bandingkan game nyata dalam tantangan bersama.
ru|По игре|По модели|Выберите пары моделей и сравните их реальные игры по общим заданиям.
it|Per gioco|Per modello|Esplora coppie di modelli e confronta i loro giochi reali su sfide comuni.
tr|Oyuna göre|Modele göre|Model çiftlerine göz atıp ortak görevlerdeki gerçek oyunlarını karşılaştır.""".splitlines():
    lang, *labels = line.split("|")
    VIEW_COPY[lang] = labels
