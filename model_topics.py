"""Hand-written bilingual landing page for the GPT-6.3 Astra game collection."""
from html import escape

MODEL = "gpt-6-3-astra"
ROUTES = {"en": "gpt-6-3-astra-games/", "zh-Hans": "zh/gpt-6-3-astra-games/"}
COPY = {
    "en": dict(TITLE="GPT-6.3 Astra Games You Can Play Online | Game Shelf",
               DESCRIPTION="Play browser games made with GPT-6.3 Astra, including Métro Paris, The Bell Pond and FLINCH. See device support and original model credits.",
               HEADING="GPT-6.3 Astra games you can play in your browser",
               INTRO="Explore official OpenAI demos and independent games credited to GPT-6.3 Astra. Each entry links to the original playable release and a source naming the model. No game files are hosted here.",
               PICKTITLE="What should I try first?",
               PICKS="On a phone, try The Bell Pond and drag mirrors to light the lotuses. For a quick 3D time trial, fly through the gates in FLINCH. On a computer, try Métro Paris for a train simulator, or explore the underwater world in Slopwater.",
               LISTTITLE="Playable games", SOURCETITLE="How we verify the model",
               SOURCE="We use the creator’s disclosure or the official showcase, not the coding tool as a proxy. A model credit does not mean a game was made in one prompt or without human edits. Device labels describe supported controls, not performance guarantees.",
               FOOTER="Game rights stay with their creators and rights holders.", RIGHTS="Rights & removal",
               NAVLABEL="Topic navigation", BROWSE="Browse all games", LANGUAGE="简体中文", ALTLANG="zh-Hans",
               PLAY="Play original", DETAILS="Game details", EVIDENCE="Model source", MOBILE="PC + mobile", PC="PC"),
    "zh-Hans": dict(TITLE="GPT-6.3 Astra 做的游戏：在线试玩合集 | Game Shelf",
                    DESCRIPTION="在线试玩 GPT-6.3 Astra 制作的浏览器游戏：巴黎地铁模拟、荷塘镜面解谜、3D 飞行竞速等。附作者、支持设备与模型出处。",
                    HEADING="GPT-6.3 Astra 做的游戏，打开浏览器就能玩",
                    INTRO="这里收录 OpenAI 官方示例和独立创作者公开发布的作品。每款都提供原版试玩入口，并附上注明模型的出处。Game Shelf 不托管游戏本体。",
                    PICKTITLE="哪款值得先试？",
                    PICKS="手机上先试《The Bell Pond》，用手指转动镜子，把光送到荷花上。想玩飞行竞速就选《FLINCH》，飞过六个世界里的计时门。用电脑可以试《Métro Paris》开巴黎地铁，或者在《Slopwater》里驾驶小潜艇。",
                    LISTTITLE="在线试玩列表", SOURCETITLE="模型归属怎么核实？",
                    SOURCE="我们以创作者公开说明或官方展示页为准，不把 Codex 等编程工具当成模型。标注模型不代表作品只用了一次提示词，也不代表没有人工修改。设备标识反映已知操作方式，不保证所有机型的性能。",
                    FOOTER="游戏版权归创作者及相关权利人所有。", RIGHTS="版权与下架",
                    NAVLABEL="专题导航", BROWSE="浏览全部游戏", LANGUAGE="English", ALTLANG="en",
                    PLAY="打开原版", DETAILS="游戏详情", EVIDENCE="模型出处", MOBILE="电脑 + 手机", PC="电脑"),
}
ZH = {
    "breakwater": "在暴风雨中的中继站执行四项任务，第一人称动作玩法。",
    "flinch": "驾驶飞行器穿过六个世界的计时门，挑战自己的纪录。",
    "metro-paris": "驾驶列车或当乘客，探索巴黎地铁的 16 条线路，查看实时交通地图。",
    "slopwater": "驾驶小潜艇，探索发光的水下世界。",
    "the-bell-pond": "旋转荷塘里的镜子，让阳光照到每一朵荷花。",
}

def create_topic(catalog, base, out, template, render, schema_html, stylever):
    entries = [entry for entry in catalog if MODEL in entry.get("models", [])]
    if not entries:
        return []
    pages = {lang:base + route for lang, route in ROUTES.items()}
    out_urls = []
    for lang, route in ROUTES.items():
        root = "../" * route.count("/")
        labels = COPY[lang]
        cards = []
        items = []
        for idx, game in enumerate(entries, 1):
            slug = game["slug"]
            name = escape(game["title"])
            detail = f"{root}games/{slug}/"
            cover = (f'<img src="{root}previews/{slug}.webp" width="480" height="270" alt="" loading="lazy">'
                     if game.get("preview_source") else "")
            text = ZH.get(slug,game["description"]) if lang == "zh-Hans" else game["description"]
            support = labels["MOBILE"] if set(game.get("devices", [])) == {"pc", "mobile"} else labels["PC"] if game.get("devices") == ["pc"] else ""
            cards.append(f'<article class="topic-card">{cover}<div class="topic-copy"><h3><a href="{detail}">{name}</a></h3><p>{escape(text)}</p>'
                         f'<p class="topic-credit">{escape(game["creator"])}{(" · " + support) if support else ""}</p>'
                         f'<div class="topic-links"><a class="btn primary" href="{escape(game["url"])}" target="_blank" rel="noopener noreferrer">{labels["PLAY"]}</a>'
                         f'<a href="{detail}">{labels["DETAILS"]}</a><a href="{escape(game["evidence_url"])}" target="_blank" rel="noopener noreferrer">{labels["EVIDENCE"]}</a></div></div></article>')
            items.append({"@type":"ListItem","position":idx,"name":game["title"],"url":base + f"games/{slug}/"})
        meta = {k:escape(v) for k,v in labels.items()}
        schema = schema_html({"@type":"CollectionPage","url":pages[lang],"name":labels["HEADING"],"inLanguage":lang,
                              "mainEntity":{"@type":"ItemList","itemListElement":items}})
        destination = out / route
        destination.mkdir(parents=True,exist_ok=True)
        (destination/"index.html").write_text(render(template, LANG=lang, ROOT=root, CANONICAL=escape(pages[lang]),
            EN=escape(pages["en"]), ZH=escape(pages["zh-Hans"]), ALT=escape(pages[labels["ALTLANG"]]),
            CARDS="".join(cards), SCHEMA=schema, STYLEVER=stylever, **meta))
        out_urls.append(pages[lang])
    return out_urls
