"""Hand-written bilingual landing page for the GPT-6.3 Astra game collection."""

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
# These two editions already receive non-brand search visits. Keep the same URLs.
COPY["es"] = dict(
    HEADING="Juegos hechos con GPT-6.3 Astra para jugar en el navegador",
    DESCRIPTION="Prueba juegos de GPT-6.3 Astra: puzles táctiles, carreras aéreas y un simulador del metro de París. Verifica el dispositivo y la fuente de cada juego.",
    INTRO="Descubre juegos de navegador creados con GPT-6.3 Astra. Cada ficha enlaza el original del autor y la fuente que identifica el modelo.",
    PICKTITLE="Qué jugar en móvil o en PC",
    PICKS="En móvil, mueve los espejos de The Bell Pond o atraviesa puertas en FLINCH. En PC, conduce un tren en Métro Paris o explora bajo el agua en Slopwater.",
    SOURCE="El modelo y los controles se indican a partir de las fuentes de cada juego. Las versiones son de sus creadores; no alojamos los archivos.",
)
COPY["tr"] = dict(
    HEADING="Tarayıcıda oynanabilen GPT-6.3 Astra oyunları",
    DESCRIPTION="GPT-6.3 Astra ile yapılan tarayıcı oyunlarını deneyin: Boğazın Ejderi, Türkçe görev rehberli City Days, bulmaca ve Paris metrosu. Cihaz desteğini ve yapımcı kaynaklarını görün.",
    INTRO="GPT-6.3 Astra ile yapılan tarayıcı oyunlarını keşfedin. Her oyunda yapımcının orijinal bağlantısı ve modelin belirtildiği kaynak bulunur.",
    PICKTITLE="Telefonda veya bilgisayarda ne oynanır?",
    PICKS="Telefonda The Bell Pond’da aynaları çevirin veya FLINCH’te kapılardan uçun. Bilgisayarda Boğazın Ejderi ile İstanbul üzerinde uçun veya City Days’in Türkçe görev rehberiyle şehir yaşamını keşfedin. Métro Paris ve Slopwater da bilgisayarda denenebilir.",
    SOURCE="Model ve kontrol bilgileri oyunun kendi kaynaklarına dayanır. Oyun dosyalarını Game Shelf barındırmaz.",
)
# Search Console (2026-12-16–22 PT): Russian Astra landing page
# 134 impressions, 4 clicks; visible queries are mostly Latin model-name variants.
# Keep the same URL and give visitors clear Russian play and device guidance.
COPY["ru"] = dict(
    HEADING="Игры GPT-6.3 Astra: играть онлайн в браузере",
    DESCRIPTION="Попробуйте игры, созданные с помощью GPT-6.3 Astra: головоломку с зеркалами The Bell Pond, гонки FLINCH и симулятор метро Парижа. Ссылки на оригиналы и управление на ПК или телефоне.",
    INTRO="Здесь собраны браузерные игры, созданные с помощью GPT-6.3 Astra: официальные примеры OpenAI и работы независимых авторов. Открывайте оригинальные версии и проверяйте, какие устройства и способы управления поддерживаются.",
    PICKTITLE="Во что сыграть на телефоне или компьютере?",
    PICKS="У The Bell Pond есть сенсорное управление: поворачивайте зеркала, чтобы осветить лотосы. Для быстрой гонки попробуйте FLINCH — пролетайте через ворота на время. На компьютере можно управлять поездом в Métro Paris или исследовать подводный мир в Slopwater.",
    SOURCE="Название модели подтверждается публикацией автора или официальным источником. Поддержка сенсорного управления не гарантирует одинаковую производительность на всех телефонах. Игры открываются на оригинальных сайтах авторов.",
)
PICK_LINKS = {
    "en": ("Touch puzzle", "Flight time trial", "Desktop train simulator", "Desktop underwater exploration"),
    "zh-Hans": ("触屏镜面解谜", "飞行计时挑战", "电脑版地铁模拟", "电脑版水下探索"),
    "es": ("Puzle táctil", "Contrarreloj aérea", "Simulador de metro para PC", "Exploración submarina para PC"),
    "tr": ("Dokunmatik bulmaca", "Süreli uçuş yarışı", "Bilgisayar için metro simülasyonu", "Bilgisayar için su altı keşfi"),
    "ru": ("Головоломка с зеркалами и сенсорным управлением", "Гонка на время", "Симулятор метро для ПК", "Подводное исследование для ПК"),
}
PICK_SLUGS = ("the-bell-pond", "flinch", "metro-paris", "slopwater")
