"""Static creator prompt excerpts, licensed originals, and clearly marked adaptations."""
import json
from html import escape
from pathlib import Path
from urllib.parse import urlsplit

PROMPTS = json.loads(Path(__file__).with_name("creator_prompts.json").read_text())
# title | original | template | public short quote | adapted | copy | copied | source | license | failed
COPY = {}
for line in """en|Creation prompt|Original prompt (licensed)|Creator's reusable template (licensed)|Author's published prompt (quotation)|Adapted prompt based on the published brief; not verbatim|Copy prompt|Copied|Source|License|Select the text to copy manually
zh-Hans|创作提示词|作者原始提示词（授权转载）|作者公开的复用模板（授权转载）|作者公开的原始提示词（短句引用）|根据作者公开题目整理的复用提示词，非逐字原文|复制提示词|已复制|引用出处|授权协议|请选中文字后手动复制
zh-Hant|創作提示詞|作者原始提示詞（授權轉載）|作者公開的重用模板（授權轉載）|作者公開的原始提示詞（短句引用）|根據作者公開題目整理的重用提示詞，非逐字原文|複製提示詞|已複製|引用出處|授權協議|請選取文字後手動複製
es|Prompt de creación|Prompt original (con licencia)|Plantilla reutilizable del autor (con licencia)|Prompt publicado por el autor (cita)|Prompt adaptado del encargo publicado; no literal|Copiar prompt|Copiado|Fuente|Licencia|Selecciona el texto para copiarlo
pt|Prompt de criação|Prompt original (licenciado)|Modelo reutilizável do criador (licenciado)|Prompt publicado pelo autor (citação)|Prompt adaptado do desafio publicado; não literal|Copiar prompt|Copiado|Fonte|Licença|Selecione o texto para copiar
fr|Prompt de création|Prompt original (sous licence)|Modèle réutilisable de l’auteur (sous licence)|Prompt publié par l’auteur (citation)|Prompt adapté de la consigne publiée ; non littéral|Copier le prompt|Copié|Source|Licence|Sélectionnez le texte pour le copier
de|Erstellungsprompt|Originalprompt (lizenziert)|Wiederverwendbare Vorlage des Autors (lizenziert)|Veröffentlichter Prompt des Autors (Zitat)|Nach der veröffentlichten Aufgabe angepasst; nicht wörtlich|Prompt kopieren|Kopiert|Quelle|Lizenz|Text zum Kopieren markieren
ja|制作プロンプト|作者の原文（ライセンスあり）|作者の再利用テンプレート（ライセンスあり）|作者が公開したプロンプト（引用）|公開された課題を元に再構成したプロンプト（原文ではありません）|プロンプトをコピー|コピー済み|出典|ライセンス|テキストを選択してコピーしてください
ko|제작 프롬프트|원본 프롬프트 (라이선스)|제작자의 재사용 템플릿 (라이선스)|제작자가 공개한 프롬프트 (인용)|공개 과제를 바탕으로 재작성한 프롬프트이며 원문이 아님|프롬프트 복사|복사됨|출처|라이선스|텍스트를 선택해 직접 복사하세요
ar|موجّه الإنشاء|الموجّه الأصلي (مرخّص)|قالب المؤلف القابل لإعادة الاستخدام (مرخّص)|موجّه المؤلف المنشور (اقتباس)|موجّه مُعاد الصياغة بناءً على المهمة المنشورة، وليس نصاً حرفياً|نسخ الموجّه|تم النسخ|المصدر|الترخيص|حدّد النص لنسخه يدوياً
hi|निर्माण प्रॉम्प्ट|मूल प्रॉम्प्ट (लाइसेंस सहित)|निर्माता का पुनः उपयोग योग्य टेम्पलेट (लाइसेंस सहित)|लेखक का प्रकाशित प्रॉम्प्ट (उद्धरण)|प्रकाशित निर्देश का अनुकूलित रूप, शब्दशः मूल नहीं|प्रॉम्प्ट कॉपी करें|कॉपी किया गया|स्रोत|लाइसेंस|कॉपी करने के लिए पाठ चुनें
id|Prompt pembuatan|Prompt asli (berlisensi)|Templat kreator yang dapat digunakan ulang (berlisensi)|Prompt yang diterbitkan kreator (kutipan)|Adaptasi dari brief publik, bukan kutipan kata demi kata|Salin prompt|Disalin|Sumber|Lisensi|Pilih teks untuk menyalin secara manual
ru|Промпт создания|Оригинальный промпт (с лицензией)|Шаблон автора для повторного использования (с лицензией)|Опубликованный автором промпт (цитата)|Адаптация опубликованного задания, не дословный оригинал|Копировать промпт|Скопировано|Источник|Лицензия|Выделите текст для копирования
it|Prompt di creazione|Prompt originale (con licenza)|Modello riutilizzabile dell’autore (con licenza)|Prompt pubblicato dall’autore (citazione)|Adattamento della consegna pubblicata, non letterale|Copia prompt|Copiato|Fonte|Licenza|Seleziona il testo per copiarlo
tr|Oluşturma istemi|Orijinal istem (lisanslı)|Yazarın yeniden kullanılabilir şablonu (lisanslı)|Yazarın yayınladığı istem (alıntı)|Yayınlanan görevden uyarlanmıştır; birebir orijinal değildir|İstemi kopyala|Kopyalandı|Kaynak|Lisans|Metni seçerek elle kopyala""".splitlines():
    lang, *labels = line.split("|")
    COPY[lang] = labels

def validate_prompts(catalog):
    slugs = {g["slug"] for g in catalog}
    for slug, record in PROMPTS.items():
        if slug not in slugs:
            raise ValueError(f"Prompt without game: {slug}")
        kind = record.get("kind")
        url = urlsplit(record.get("source", ""))
        if kind not in ("original", "template", "quote", "adapted") or url.scheme != "https" or not url.hostname or url.username or url.password:
            raise ValueError(f"Invalid prompt evidence: {slug}")
        text = record.get("text")
        if not isinstance(text, str) or not 0 < len(text.strip()) <= 30000:
            raise ValueError(f"Invalid prompt text: {slug}")
        if kind in ("original","template") and not record.get("license"):
            raise ValueError(f"Licensed prompt requires notice: {slug}")
        if kind == "quote" and len(text.split()) > 25:
            raise ValueError(f"Quote exceeds editorial limit: {slug}")

def prompt_panel(entry, lang):
    p = PROMPTS.get(entry["slug"])
    if not p:
        return ""
    title, original, template, quote, adapted, copy, done, source, license_label, failure = COPY[lang]
    label = {"original":original, "template":template, "quote":quote, "adapted":adapted}[p["kind"]]
    notice = ""
    if p.get("license"):
        notice = f'<details class="prompt-license"><summary>{escape(license_label)}</summary><pre dir="auto">{escape(p["license"])}</pre></details>'
    return (f'<section class="info prompt-panel" data-prompt-kind="{p["kind"]}" aria-labelledby="creation-prompt">'
            f'<div class="prompt-heading"><h2 id="creation-prompt">{escape(title)}</h2>'
            f'<button type="button" class="btn prompt-copy" data-copy-prompt data-done="{escape(done, quote=True)}" data-failure="{escape(failure, quote=True)}" hidden>{escape(copy)}</button></div>'
            f'<p class="prompt-provenance">{escape(label)}</p>'
            f'<pre class="prompt-text" dir="auto" tabindex="0" data-prompt-text>{escape(p["text"])}</pre>'
            f'<p role="status" class="prompt-status" aria-live="polite"></p>'
            f'<p class="prompt-source">{escape(source)}: <a target="_blank" rel="external noopener noreferrer" href="{escape(p["source"], quote=True)}">{escape(entry["creator"])}</a></p>{notice}</section>')
