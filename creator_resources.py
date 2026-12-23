"""Optional links to source material published by a game's creator."""
from html import escape
from prompt_panel import prompt_panel

COPY = {
    "en": ("From the creator", "Watch the game video", "Read the original prompt"),
    "zh-Hans": ("作者公开的创作素材", "看游戏视频", "看原始提示词"),
    "zh-Hant": ("作者公開的創作素材", "看遊戲影片", "看原始提示詞"),
    "es": ("Del creador", "Ver el vídeo del juego", "Leer el prompt original"),
    "pt": ("Do criador", "Ver vídeo do jogo", "Ler o prompt original"),
    "fr": ("Par le créateur", "Voir la vidéo du jeu", "Lire le prompt original"),
    "de": ("Vom Entwicklerteam", "Spielvideo ansehen", "Originalprompt lesen"),
    "ja": ("作者が公開した制作資料", "ゲーム映像を見る", "元のプロンプトを読む"),
    "ko": ("제작자가 공개한 자료", "게임 영상 보기", "원본 프롬프트 읽기"),
    "ar": ("من مطوّر اللعبة", "شاهد فيديو اللعبة", "اقرأ الموجّه الأصلي"),
    "hi": ("निर्माता की सामग्री", "गेम का वीडियो देखें", "मूल प्रॉम्प्ट पढ़ें"),
    "id": ("Dari kreator", "Tonton video game", "Baca prompt asli"),
    "ru": ("От автора", "Смотреть видео об игре", "Читать исходный промпт"),
    "it": ("Dall’autore", "Guarda il video del gioco", "Leggi il prompt originale"),
    "tr": ("Yapımcıdan", "Oyun videosunu izle", "Orijinal istemi oku"),
}

def creator_resources(entry, lang):
    title, video, prompt = COPY[lang]
    links = []
    for key, label in (("video_url", video), ("prompt_url", prompt)):
        if key not in entry:
            continue
        url = escape(entry[key], quote=True)
        links.append(f'<a class="btn" href="{url}" target="_blank" rel="external noopener noreferrer">{escape(label)}</a>')
    panel = prompt_panel(entry, lang)
    if not links:
        return panel
    return panel + (f'<section class="info" aria-labelledby="creator-resources">'
            f'<h2 id="creator-resources">{escape(title)}</h2><div class="actions">{"".join(links)}</div></section>')
