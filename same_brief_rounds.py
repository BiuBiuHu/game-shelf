"""Generate comparisons from an editorially verified same-prompt registry.

Intake must establish the shared brief from creators or a common public challenge, confirm
play in each version and capture real previews before registering the round.
Identical game names or similar mechanics alone are not evidence.
"""
import json
import re
from pathlib import Path
from urllib.parse import urlsplit
from quick_art import has_gameplay_preview
from game_translations import DESCRIPTIONS

ROUNDS = json.loads(Path(__file__).with_name("same_brief_rounds.json").read_text())

# Localized framing; game-specific gameplay descriptions come from the
# existing localized catalog rather than copied prompts.
COPY = {}
for row in """en|Play and compare different models responding to the same game brief. Compare the actual controls and gameplay, not scores on a model leaderboard.|The creator gave two models the same open-ended prompt and ten minutes each. Play both interpretations; they do not have identical rules.
zh-Hans|不同模型用相同题目制作游戏。直接试玩、比较操控和玩法，不用分数给模型排名。|作者给两个模型同一个开放创作题，每个十分钟。试玩两种诠释；它们的玩法规则并不相同。
zh-Hant|不同模型用相同題目製作遊戲。直接試玩、比較操控和玩法，不用分數替模型排名。|作者給兩個模型同一個開放創作題，每個十分鐘。試玩兩種詮釋；它們的玩法規則並不相同。
es|Juega a las versiones de distintos modelos con el mismo encargo. Compara los controles y la jugabilidad, no una clasificación de modelos.|El creador dio a dos modelos el mismo encargo abierto y diez minutos a cada uno. Prueba ambas interpretaciones; sus reglas son distintas.
pt|Jogue as versões de diferentes modelos para o mesmo desafio. Compare controles e jogabilidade, não um ranking de modelos.|O criador deu aos dois modelos o mesmo desafio aberto e dez minutos para cada um. Experimente ambas as interpretações; as regras são diferentes.
fr|Jouez aux versions de différents modèles pour un même défi. Comparez les commandes et le jeu, pas un classement des modèles.|Le créateur a soumis la même consigne ouverte aux deux modèles, dix minutes chacun. Essayez les deux interprétations ; leurs règles diffèrent.
de|Spiele die Versionen verschiedener Modelle zur selben Aufgabe. Vergleiche Steuerung und Spielgefühl, nicht eine Modellrangliste.|Der Entwickler gab zwei Modellen dieselbe offene Aufgabe und je zehn Minuten. Probiere beide Interpretationen; die Regeln unterscheiden sich.
ja|同一課題の異なるモデル版を遊び、操作感やルールを比べよう。モデルの順位付けではありません。|制作者は二つのモデルに同じ自由課題と各10分を与えました。二つの解釈は異なるルールです。
ko|동일 과제를 다른 모델로 구현한 버전을 플레이하고 조작과 게임성을 비교하세요. 모델 순위표가 아닙니다.|제작자는 두 모델에 같은 자유 주제와 각각 10분을 주었습니다. 두 해석의 게임 규칙은 다릅니다.
ar|العب نسخ المهمة نفسها من نماذج مختلفة وقارن التحكم وأسلوب اللعب، لا ترتيب النماذج.|أعطى المطور نموذجين المهمة المفتوحة نفسها وعشر دقائق لكل منهما. جرّب التفسيرين؛ قواعد اللعب مختلفة.
hi|एक ही गेम विषय के अलग मॉडल संस्करण खेलें। नियंत्रण और गेमप्ले की तुलना करें, मॉडल रैंकिंग नहीं।|निर्माता ने दो मॉडलों को एक ही खुला विषय और दस-दस मिनट दिए। दोनों रचनाएँ खेलें; उनके नियम समान नहीं हैं।
id|Mainkan versi berbagai model dari brief yang sama. Bandingkan kontrol dan pengalaman bermain, bukan peringkat model.|Kreator memberi dua model brief terbuka yang sama dan masing-masing sepuluh menit. Coba keduanya; aturan permainannya berbeda.
ru|Сыграйте в версии одной задачи от разных моделей. Сравните управление и игровой процесс, а не рейтинг моделей.|Автор дал двум моделям одну открытую задачу и по десять минут. Попробуйте обе интерпретации: правила у них разные.
it|Gioca alle versioni dello stesso compito create con modelli diversi. Confronta i comandi e il gameplay, non una classifica dei modelli.|L'autore ha dato a due modelli lo stesso compito aperto e dieci minuti ciascuno. Prova entrambe le interpretazioni; le regole sono diverse.
tr|Aynı görev için farklı modellerin ürettiği oyunları oyna. Kontrol ve oynanışı karşılaştır, model sıralaması değil.|Yapımcı iki modele aynı açık uçlu görevi ve onar dakika verdi. İki yorumu dene; oyun kuralları farklı.""".splitlines():
    locale, same, open_ended = row.split("|")
    COPY[locale] = {"same": same, "open": open_ended}


def route_for(round_):
    return round_["key"] + "-model-comparison/"


def shared_launch_group(games, rounds=None):
    """Allow shared creator pages only for explicitly attested model editions.

    A fragment or tracking parameter is not an edition. All entries must use
    the exact same real launch page, creator, and model evidence, specify
    distinct visible selectors, and belong to an explicit same-brief round.
    """
    if len(games) < 2:
        return False
    selectors = [g.get("launch_variant") for g in games]
    models = [tuple(g.get("models", [])) for g in games]
    if (not all(isinstance(v, str) and v.strip() for v in selectors)
            or len(set(selectors)) != len(games)
            or not all(len(m) == 1 for m in models)
            or len(set(models)) != len(games)
            or len({g["url"] for g in games}) != 1
            or len({g.get("creator") for g in games}) != 1
            or not all(g.get("creator") and g.get("evidence_url") == g["url"]
                       and has_gameplay_preview(g) for g in games)):
        return False
    slugs = {g["slug"] for g in games}
    return any(r.get("shared_launch") is True and r["mode"] == "same"
               and r["source"] == games[0]["url"]
               and r["creator"] == games[0]["creator"]
               and set(r["slugs"]) == slugs for r in (ROUNDS if rounds is None else rounds))


# Explicitly reviewed report cards: each fragment selects a separate playable
# scene, not a tracking suffix or a second listing of the same game.
REPORT_SCENES = {
    "https://www.tokrace.com/zh-CN/guides/kimi-k3-2-flash-creative": {
        "08-rubiks-cube-solve": "tokrace-cube-kimi",
        "04-downhill-ski-game": "tokrace-ski-kimi",
        "09-tesla-roadster-ramp": "tokrace-roadster-kimi",
    },
    "https://www.tokrace.com/zh-CN/guides/hy4-1-flash-aa3d": {
        "scene-08": "tokrace-cube-hy41",
        "scene-04": "tokrace-ski-hy41",
        "scene-09": "tokrace-roadster-hy41",
    },
}


def verified_report_scenes(base, games):
    """Only exact, independently verified anchored scenes may share a report."""
    scenes = REPORT_SCENES.get(base, {})
    anchors = [urlsplit(g["url"]).fragment for g in games]
    return (len(set(anchors)) == len(games)
            and all(scenes.get(anchor) == g["slug"]
                    and g["url"] == f"{base}#{anchor}"
                    and g.get("evidence_url") == base
                    and g.get("preview_source") == g["url"]
                    and g.get("creator") == "TOKRACE"
                    and g.get("launch_variant")
                    and has_gameplay_preview(g)
                    for anchor, g in zip(anchors, games)))


def validate_launch_sources(catalog):
    groups = {}
    for game in catalog:
        key = game["url"].split("#", 1)[0].rstrip("/")
        groups.setdefault(key, []).append(game)
    for base, games in groups.items():
        if len(games) > 1 and not (shared_launch_group(games) or verified_report_scenes(base, games)):
            raise ValueError("Duplicate game URL: " + ", ".join(g["slug"] for g in games))

def verified_rounds(catalog):
    """Fail closed if a registered round loses a game, evidence or real image."""
    by_slug = {g["slug"]: g for g in catalog}
    seen = set()
    for round_ in ROUNDS:
        key = round_["key"]
        if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", key) or key in seen:
            raise ValueError(f"Invalid/duplicate same-brief round key: {key}")
        seen.add(key)
        slugs = round_["slugs"]
        if round_["mode"] not in ("same", "open") or len(slugs) < 2 or len(set(slugs)) != len(slugs):
            raise ValueError(f"Invalid same-brief round: {key}")
        source = urlsplit(round_["source"])
        if source.scheme != "https" or not source.hostname:
            raise ValueError(f"Missing shared challenge evidence: {key}")
        if not all(s in by_slug for s in slugs):
            continue
        games = [by_slug[s] for s in slugs]
        # Each edition needs its own documented primary model, original URL
        # and tested screenshot. Never group solely by title.
        primary_ids = {tuple(g.get("models", [])[:1]) for g in games}
        if len(primary_ids) < 2 or () in primary_ids:
            continue
        if len({g["url"] for g in games}) != len(games) and not shared_launch_group(games, [round_]):
            continue
        if not all(g.get("evidence_url") and g.get("creator") and has_gameplay_preview(g) for g in games):
            continue
        yield round_, games


def title_for(round_, lang):
    return round_.get({"zh-Hans":"title_zh","zh-Hant":"title_zh_hant"}.get(lang,"title"), round_["title"])


def round_copy(round_, games, lang, models):
    title = title_for(round_, lang)
    names = list(dict.fromkeys(models[g["models"][0]] for g in games))
    heading = title + " · " + " vs ".join(names)
    detail = DESCRIPTIONS.get(games[0]["slug"], {}).get(lang, games[0]["description"])
    intro = COPY[lang][round_["mode"]] + " " + detail
    return heading, intro
