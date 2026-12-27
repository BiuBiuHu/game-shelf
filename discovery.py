"""Editor-verified dates and links to prompts published by the creators."""
from html import escape
from game_titles import display_title
from prompt_panel import PROMPTS, COPY

ADDED = {"snow-day-frostwood": "2026-12-28T00:34", "breakwater-kimi-pro": "2026-12-28T00:03", "dead-water-opus55": "2026-12-28T00:03", "storm-runner-qwen4": "2026-12-27T23:33", "blackwater-mistral-nano": "2026-12-27T23:33", "angry-sling-2026": "2026-12-27T23:04", "neon-punk-breaker": "2026-12-27T22:34", "finance-agent-office": "2026-12-27T22:04", "stormglass-ember-crown": "2026-12-27T21:35", "qwen-green-island": "2026-12-27T20:40", "heavens-will": "2026-12-27T20:04", "sheepdog-round-up": "2026-12-27T19:35", "harvest-day-qwen": "2026-12-27T19:05", "the-line-ski": "2026-12-27T18:36", "moon-mini-golf": "2026-12-27T18:06", "emberdeep-last-light": "2026-12-27T17:34", "cookie-letters": "2026-12-27T16:05", "fairy-lights": "2026-12-27T15:36", "santa-unseen": "2026-12-27T15:05", "knotted": "2026-12-27T14:34", "love-notes": "2026-12-27T14:03", "squeeze-in": "2026-12-27T13:35", "lantern-wake": "2026-12-27T13:03", "shadowwright": "2026-12-27T12:06", "pocket-solstice": "2026-12-27T11:36", "the-last-resurface": "2026-12-27T11:06", "kagero-ring": "2026-12-27T10:35", "project-arena": "2026-12-27T10:04", "vault-breach": "2026-12-27T09:36", "crownfall-tower-defense": "2026-12-27T09:04", "kentou-ichimen": "2026-12-27T08:34", "tilt-the-season": "2026-12-27T08:05", "year-of-the-fist": "2026-12-27T06:04", "stompling": "2026-12-27T03:34", "dig-day": "2026-12-27T03:03", "tenfold": "2026-12-27T02:36", "clear-house": "2026-12-27T01:36", "scrawlmancer": "2026-12-27T01:03", "history-repeats": "2026-12-27T00:31", "monsternum": "2026-12-27T00:02", "furlong": "2026-12-26T22:34", "towel-for-one": "2026-12-26T22:05", "wool-over": "2026-12-26T21:34", "dark-o-clock": "2026-12-26T21:04", "slop-survivors": "2026-12-26T20:35", "odd-duck": "2026-12-26T19:31", "tome-sweet-tome": "2026-12-26T19:04", "soil": "2026-12-26T18:04", "aurora-dash": "2026-12-26T17:05", "primal-dungeon": "2026-12-26T15:36", "ember-island": "2026-12-26T15:05", "tiltyard": "2026-12-26T14:37", "too-many-presents": "2026-12-26T14:04", "sundive": "2026-12-26T13:34", "box-starlight-town": "2026-12-26T13:05", "thousand-li": "2026-12-26T12:32", "foldwing": "2026-12-26T11:34", "riviera-rush": "2026-12-26T11:03", "city-days": "2026-12-26T10:35", "bogazin-ejderi": "2026-12-26T10:04", "hush-orbit": "2026-12-26T09:36", "laundry-express": "2026-12-26T09:05", "prisma-escape": "2026-12-26T08:33", "core-breach": "2026-12-26T08:03", "find-santa-in-korea": "2026-12-26T07:34", "mall-rats-gt": "2026-12-26T07:03", "pizza-bluff": "2026-12-26T06:36", "kanto-hoops": "2026-12-26T06:01", "quillan-bay": "2026-12-26T05:02", "small-hours": "2026-12-26T05:02", "domino-sandbox": "2026-12-26T05:02", "secondhand-legends": "2026-12-26T04:32", "kandil": "2026-12-26T04:32", "wicktock": "2026-12-26T04:03", "neon-voxel-mech-arena": "2026-12-26T02:07", "plus-one":"2026-12-26T01:38", "era-rally": "2026-12-26T01:05", "sloshi": "2026-12-26T00:32", "concourse-divide-sonnet": "2026-12-26T00:32", "concourse-divide-opus": "2026-12-26T00:32", "concourse-divide-carbon": "2026-12-26T00:32", "concourse-divide-helium": "2026-12-26T00:32", "concourse-divide-kimi": "2026-12-26T00:02", "skyhook-cargo-carbon": "2026-12-26T00:02", "skyhook-cargo-helium": "2026-12-26T00:02", "skyhook-cargo-sonnet": "2026-12-26T00:02", "skyhook-cargo-opus": "2026-12-26T00:02", "skyhook-cargo-kimi": "2026-12-26T00:02", "low-poly-tower-defense-kimi": "2026-12-25T23:39", "ember-glider-kimi": "2026-12-25T23:39", "rainy-forest-rally": "2026-12-25T23:24", "domino-cathedral-mistral-5-flash": "2026-12-25T22:34", "domino-cathedral-mistral-5-nano": "2026-12-25T22:34", "domino-cathedral-gemini-helium": "2026-12-25T22:34", "domino-cathedral-hy41": "2026-12-25T22:07", "domino-cathedral-qwen4": "2026-12-25T22:07", "slapstitch": "2026-12-25T20:06", "ember-crown-opus56": "2026-12-25T19:35", "ember-crown-neon": "2026-12-25T19:35", "ember-crown-opus55": "2026-12-25T19:35", "candlewake": "2026-12-25T18:34", "let-go": "2026-12-25T18:02", "keep-the-moon": "2026-12-25T17:32", "marmalade-bay-sonnet": "2026-12-25T16:06", "hotwire-bay-opus": "2026-12-25T15:36", "costa-verde-astra": "2026-12-25T15:36", "suneater": "2026-12-25T12:36", "fireworks-for-nian": "2026-12-25T12:05", "maze-munch-opus": "2026-12-25T11:34", "maze-munch-astra": "2026-12-25T11:34", "hole-market-emilyduet": "2026-12-25T11:06", "bus-jam-emilyduet": "2026-12-25T10:35", "boba-toss-emilyduet": "2026-12-25T10:05", "dollop-fable52": "2026-12-25T09:30", "plip-neon": "2026-12-25T09:03", "dollop-sonnet56": "2026-12-25T08:34", "penguin-post-opus55": "2026-12-25T08:03", "penguin-post-opus56": "2026-12-25T08:03", "night-drift-helium": "2026-12-25T07:33", "pancake-emilyduet": "2026-12-25T01:35", "fishing-emilyduet": "2026-12-25T01:05", "hamster-crossing-emilyduet": "2026-12-25T00:34", "pearl-runner-emilyduet": "2026-12-25T00:08", "lummock": "2026-12-24T23:37", "more-of-gravy": "2026-12-24T23:06", "tinsel-line": "2026-12-24T22:35", "some-assembly-required": "2026-12-24T22:05", "elephant-in-the-room": "2026-12-24T21:36", "sevenflops": "2026-12-24T21:03", "par-three": "2026-12-24T20:40", "first-no-l": "2026-12-24T20:04", "seen-gerald": "2026-12-24T19:35", "grand-humbug": "2026-12-24T19:05", "not-even-a-mouse": "2026-12-24T18:36", "knot-before-christmas": "2026-12-24T18:08", "beacon-bay": "2026-12-24T17:38", "snowball-panda": "2026-12-24T17:09", "screw-emilyduet": "2026-12-25T03:04", "night-market-stack-opus": "2026-12-25T02:04", "night-market-stack-astra": "2026-12-25T02:04", "night-market-stack-fable": "2026-12-25T02:04", "blackout-protocol-sector9-m4": "2026-12-24T16:34", "sushi-sort-emilyduet": "2026-12-24T14:08", "tangyuan-merge-emilyduet": "2026-12-24T13:35", "jelly-blocks-emilyduet": "2026-12-24T13:35", "draw-world-emilyduet": "2026-12-24T13:07", "tube-sort-emilyduet": "2026-12-24T13:04", "arrow-escape-emilyduet": "2026-12-24T12:34", "wobble-zoo": "2026-12-24T12:08", "slice-fair": "2026-12-24T11:35", "pave": "2026-12-24T11:04", "cat-nap": "2026-12-24T10:34", "voxel-sandbox-opus": "2026-12-24T09:34", "voxel-sandbox-sonnet": "2026-12-24T09:34", "maple-disc": "2026-12-24T09:05", "lantern-rock": "2026-12-24T08:34", "glimmerie": "2026-12-24T08:04", "nook-and-tidy": "2026-12-24T07:33", "snaggle-yarn-dragon": "2026-12-24T07:03", "lazy-tuna": "2026-12-24T06:38", "cookie-hunter": "2026-12-24T06:13", "mannequin-night-muse": "2026-12-24T05:34", "mannequin-night-helium": "2026-12-24T05:04", "mannequin-night-sonnet": "2026-12-24T04:34", "mannequin-night-opus": "2026-12-24T04:04", "mannequin-night-astra": "2026-12-24T03:36", "moonslam": "2026-12-24T02:36", "marble-mayhem-helium": "2026-12-24T02:04", "marble-mayhem-opus": "2026-12-24T01:34", "marble-mayhem-astra": "2026-12-24T01:04", "blizzard-drift-helium": "2026-12-24T00:34", "blizzard-drift-muse": "2026-12-24T00:04", "blizzard-drift-astra": "2026-12-23T23:34", "planet-smasher-astra": "2026-12-23T23:04", "planet-smasher-muse": "2026-12-23T22:33", "planet-smasher-helium": "2026-12-23T22:04", "christmas-express-muse": "2026-12-23T21:36", "magnet-league-muse": "2026-12-23T21:04", "magnet-league-astra": "2026-12-23T20:35", "kiln-time": "2026-12-23T20:03", "christmas-express-sonnet": "2026-12-23T19:38", "christmas-express-opus": "2026-12-23T19:38", "sanjay-city-life": "2026-12-23T19:10", "code-finder-ep0": "2026-12-23T18:34", "silicon-trail": "2026-12-23T18:04", "monolith-breaker": "2026-12-23T17:33", "scuff-club": "2026-12-23T17:06", "die-on-your-mark": "2026-12-23T16:08", "undelivered": "2026-12-23T15:07", "out-in-480": "2026-12-23T14:34", "origami": "2026-12-23T14:04", "cebados": "2026-12-23T13:36", "ramen-rush-muse": "2026-12-23T13:04", "ramen-rush-helium": "2026-12-23T12:34", "last-blockbuster-opus55": "2026-12-23T12:07", "ramen-rush-astra": "2026-12-23T11:34", "lukewarm": "2026-12-23T11:04", "last-rewind-video": "2026-12-23T10:34", "hodomari-lights": "2026-12-23T10:04", "cuatro-en-raya": "2026-12-23T09:33", "gelgit": "2026-12-23T09:03", "vapurda-simit-opus": "2026-12-23T08:33", "ham-sandwich": "2026-12-23T08:03", "beltworks": "2026-12-23T07:05", "plumb": "2026-12-23T06:33", "dancing-robots": "2026-12-23T05:33", "mate-o-muerte": "2026-12-23T05:05", "daylight-saving": "2026-12-23T04:37", "apex-rush-superbike": "2026-12-23T04:03", "magnet-league-opus": "2026-12-23T03:05", "planet-smasher-sonnet": "2026-12-23T02:31", "planet-smasher-opus": "2026-12-23T02:01", "blizzard-drift-sonnet": "2026-12-23T01:32", "blizzard-drift-opus": "2026-12-23T01:01", "two-tickets-one-day": "2026-12-23T00:32", "broadside": "2026-12-23T00:00", "whiteout-run-opus": "2026-12-22T23:33", "bloom-isle": "2026-12-22T23:01", "marble-mayhem-sonnet": "2026-12-22T22:32", "magnet-league-sonnet": "2026-12-22T22:02", "ramen-rush-opus": "2026-12-22T21:30", "ramen-rush-sonnet": "2026-12-22T21:06", "stone-piano": "2026-12-22T20:04", "dockside-at-dawn": "2026-12-22T19:06", "hanami-gp": "2026-12-22T18:34", "the-pile": "2026-12-22T18:08", "echo-cave": "2026-12-22T17:03", "tick-tock-extinct": "2026-12-22T16:37", "pase-al-hueco": "2026-12-22T16:03", "perigee": "2026-12-22T15:33", "moonwake": "2026-12-22T15:32", "moglass": "2026-12-22T15:04", "potkukelkka": "2026-12-22T14:33", "sunset-clash": "2026-12-22T14:06", "hold-up-the-sun": "2026-12-22T13:00", "rockfield-3d-astra": "2026-12-22T11:38", "looptown": "2026-12-22T11:30", "times-table": "2026-12-22T11:10", "rockfield-3d": "2026-12-22T10:30", "christmas-express-helium": "2026-12-22T10:00", "tire-money": "2026-12-22", "find-the-usb": "2026-12-21", "starlight-sleigh": "2026-12-21", "wickfall": "2026-12-21", "youyuan": "2026-12-21", "aurelia-isle-of-light": "2026-12-21", "embervale": "2026-12-21", "lightkeeper": "2026-12-17", "torched": "2026-12-17"}
LABELS = {
    "en": ("Recently added", "Creator-shared prompts", "Read original prompt"),
    "zh-Hans": ("最近上架", "作者公开的提示词", "查看原始提示词"),
    "zh-Hant": ("最近上架", "作者公開的提示詞", "查看原始提示詞"),
    "es": ("Añadidos recientemente", "Prompts de los creadores", "Ver prompt original"),
    "pt": ("Adicionados recentemente", "Prompts dos criadores", "Ver prompt original"),
    "fr": ("Ajouts récents", "Prompts des créateurs", "Voir le prompt d’origine"),
    "de": ("Neu hinzugefügt", "Prompts der Urheber", "Original-Prompt ansehen"),
    "ja": ("新着ゲーム", "作者公開のプロンプト", "元のプロンプトを見る"),
    "ko": ("최근 추가", "제작자가 공개한 프롬프트", "원본 프롬프트 보기"),
    "ar": ("أضيفت مؤخرًا", "مطالبات نشرها المبدعون", "عرض المطالبة الأصلية"),
    "hi": ("हाल में जोड़े गए", "रचनाकारों के प्रकाशित प्रॉम्प्ट", "मूल प्रॉम्प्ट देखें"),
    "id": ("Baru ditambahkan", "Prompt dari kreator", "Lihat prompt asli"),
    "ru": ("Недавно добавлены", "Промпты от авторов", "Смотреть исходный промпт"),
    "it": ("Aggiunti di recente", "Prompt degli autori", "Vedi il prompt originale"),
    "tr": ("Son eklenenler", "Yapımcıların paylaştığı komutlar", "Orijinal komutu gör"),
}

def prompt_link(url, label):
    return f'<a href="{escape(url)}" target="_blank" rel="noopener noreferrer">{escape(label)}</a>'

def newest(entries, lang):
    picks=sorted((e for e in entries if e["slug"] in ADDED),
                 key=lambda e: (ADDED[e["slug"]], e["title"]), reverse=True)[:3]
    if not picks:
        return ""
    links="".join(f'<a class="btn" href="games/{e["slug"]}/" target="_blank" rel="noopener"><bdi>{escape(display_title(e,lang))}</bdi></a>' for e in picks)
    return f'<section class="topic-links" aria-label="{escape(LABELS[lang][0])}"><strong>{escape(LABELS[lang][0])}</strong>{links}</section>'

def prompt_entries(entries):
    """Union of accessible on-site prompt records and author-published links."""
    unique = {}
    for e in entries:
        if e.get("prompt_url") or e["slug"] in PROMPTS:
            unique.setdefault(e["slug"], e)
    return list(unique.values())


def prompt_section(entries, lang, root):
    picks = prompt_entries(entries)
    if not picks:
        return ""
    _, heading, label = LABELS[lang]
    labels=COPY[lang]
    kinds={"original":labels[1], "template":labels[2], "quote":labels[3], "adapted":labels[4]}
    rows=[]
    for e in picks:
        slug=e["slug"]
        record=PROMPTS.get(slug)
        detail=f"{root}games/{slug}/"
        if record:
            detail+="#creation-prompt"
        item=f'<li><a href="{detail}" target="_blank" rel="noopener"><bdi>{escape(display_title(e,lang))}</bdi></a>'
        if record:
            item+=f' · {escape(kinds[record["kind"]])} · {prompt_link(record["source"], labels[7])}'
        if e.get("prompt_url") and (not record or e["prompt_url"] != record["source"]):
            item+=' · '+prompt_link(e["prompt_url"],label)
        rows.append(item+'</li>')
    return f'<section id="creator-prompts" aria-labelledby="creator-prompts-title"><h2 id="creator-prompts-title">{escape(heading)} <small>({len(picks)})</small></h2><ul>{"".join(rows)}</ul></section>'
