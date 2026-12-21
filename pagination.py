"""Crawlable archive routes and accessible page controls."""
from html import escape

PAGE_SIZE = 24
LABELS = {
    "en": ("Game pages", "Page", "Previous", "Next"),
    "zh-Hans": ("游戏列表分页", "第 {n} 页", "上一页", "下一页"),
    "zh-Hant": ("遊戲清單分頁", "第 {n} 頁", "上一頁", "下一頁"),
    "es": ("Páginas de juegos", "Página", "Anterior", "Siguiente"),
    "pt": ("Páginas de jogos", "Página", "Anterior", "Próxima"),
    "fr": ("Pages de jeux", "Page", "Précédente", "Suivante"),
    "de": ("Spieleseiten", "Seite", "Zurück", "Weiter"),
    "ja": ("ゲーム一覧のページ", "{n} ページ", "前へ", "次へ"),
    "ko": ("게임 목록 페이지", "{n}페이지", "이전", "다음"),
    "ar": ("صفحات الألعاب", "الصفحة", "السابقة", "التالية"),
    "hi": ("गेम सूची के पृष्ठ", "पृष्ठ", "पिछला", "अगला"),
    "id": ("Halaman game", "Halaman", "Sebelumnya", "Berikutnya"),
    "ru": ("Страницы игр", "Страница", "Назад", "Далее"),
    "it": ("Pagine dei giochi", "Pagina", "Precedente", "Successiva"),
    "tr": ("Oyun sayfaları", "Sayfa", "Önceki", "Sonraki"),
}

def page_route(page):
    return "" if page == 1 else f"page/{page}/"

def page_label(lang, page):
    word = LABELS[lang][1]
    return word.format(n=page) if "{n}" in word else f"{word} {page}"

def pagination(lang, current, count, root):
    if count < 2:
        return ""
    label, _, previous, following = LABELS[lang]
    home = root or "./"
    def href(n):
        return escape(home + page_route(n) + "#games")
    def step(kind, n, name):
        bounded = min(count,max(1,n))
        hidden = " hidden" if n != bounded else ""
        return f'<a class="btn" data-page-step="{kind}" href="{href(bounded)}" rel="{kind}"{hidden}>{escape(name)}</a>'
    links = []
    for n in range(1,count+1):
        current_attr = ' aria-current="page"' if n==current else ""
        links.append(f'<a class="btn" data-catalog-page="{n}" href="{href(n)}" aria-label="{escape(page_label(lang,n))}"{current_attr}>{n}</a>')
    return ('<nav class="catalog-pagination" data-catalog-pager aria-label="'+escape(label)+'">'
        + step("prev",current-1,previous) + "".join(links) + step("next",current+1,following) + "</nav>")
