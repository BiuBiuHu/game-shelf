"""Static locale routes for the languages offered in the browser."""
import json
import re
from html import escape
from pathlib import Path
from challenge_column import COPY as CHALLENGE_COPY

ROOT = Path(__file__).resolve().parent
MESSAGES = json.loads(re.search(r"const messages = (\{[\s\S]*?\n\});", (ROOT/"assets/i18n.js").read_text())[1])
LOCALES = {lang: ("" if lang == "en" else "zh/" if lang == "zh-Hans" else lang.lower() + "/")
           for lang in MESSAGES}
TEXT = {}
for line in """en|AI models|Games made with {model}|Play in your browser|Model source|Browse original playable games and see which AI model creators used.
zh-Hans|创作模型|{model} 做的游戏|浏览器在线试玩|模型出处|按创作模型找游戏，查看原版试玩链接、作者和出处。
zh-Hant|創作模型|{model} 做的遊戲|瀏覽器線上試玩|模型出處|依創作模型找遊戲，查看原版試玩連結、作者與出處。
es|Modelos de IA|Juegos creados con {model}|Juega en el navegador|Fuente del modelo|Explora juegos originales y consulta qué modelo de IA usó cada creador.
pt|Modelos de IA|Jogos feitos com {model}|Jogue no navegador|Fonte do modelo|Explore jogos originais e confira qual modelo de IA cada criador usou.
fr|Modèles d’IA|Jeux créés avec {model}|Jouez dans votre navigateur|Source du modèle|Découvrez les jeux originaux et le modèle d’IA utilisé par leurs créateurs.
de|KI-Modelle|Spiele mit {model}|Direkt im Browser spielen|Quelle zum Modell|Entdecke die Originalspiele und erfahre, welches KI-Modell ihre Entwickler verwendet haben.
ja|AIモデル|{model}で作られたゲーム|ブラウザーで遊ぶ|モデルの出典|オリジナルのゲームを遊び、制作者が使用したAIモデルを確認できます。
ko|AI 모델|{model}로 만든 게임|브라우저에서 플레이|모델 출처|원본 게임을 즐기고 제작자가 사용한 AI 모델을 확인하세요.
ar|نماذج الذكاء الاصطناعي|ألعاب صُنعت باستخدام {model}|العب في المتصفح|مصدر النموذج|استكشف الألعاب الأصلية واعرف نموذج الذكاء الاصطناعي الذي استخدمه كل مطوّر.
hi|एआई मॉडल|{model} से बने गेम|ब्राउज़र में खेलें|मॉडल का स्रोत|मूल गेम देखें और जानें कि निर्माताओं ने कौन-सा एआई मॉडल इस्तेमाल किया।
id|Model AI|Game buatan {model}|Main di browser|Sumber model|Jelajahi game asli dan lihat model AI yang digunakan pembuatnya.
ru|Модели ИИ|Игры, созданные с {model}|Играйте в браузере|Источник сведений о модели|Открывайте оригинальные игры и узнавайте, какой моделью ИИ пользовались их авторы.
it|Modelli di IA|Giochi creati con {model}|Gioca sul browser|Fonte del modello|Esplora i giochi originali e scopri quale modello di IA hanno usato gli autori.
tr|Yapay zekâ modelleri|{model} ile yapılan oyunlar|Tarayıcıda oyna|Modelin kaynağı|Orijinal oyunları keşfet ve yapımcıların kullandığı yapay zekâ modellerini gör.""".splitlines():
    lang, label, model, play, evidence, intro = line.split("|")
    TEXT[lang] = dict(label=label, model=model, play=play, evidence=evidence, intro=intro)

def alternates(base, route):
    pairs = [('x-default',base+route)] + [(lang,base+prefix+route) for lang,prefix in LOCALES.items()]
    return "".join(f'<link rel="alternate" hreflang="{lang}" href="{escape(url)}">' for lang,url in pairs)

def meta(base, route, lang, title, description):
    return dict(LANG=lang, DIR="rtl" if lang=="ar" else "ltr", TITLE=escape(title), DESCRIPTION=escape(description),
                ALTERNATES=alternates(base,route), CANONICAL=escape(base+LOCALES[lang]+route),
                AUTOMATIC="true" if lang=="en" and not route else "false")

CONTACT_EMAIL = "biubiu_skyline@163.com"
CONTACT = {
    "en": "Contact", "zh-Hans": "联系我们", "zh-Hant": "聯絡我們",
    "es": "Contacto", "pt": "Contato", "fr": "Contact", "de": "Kontakt",
    "ja": "お問い合わせ", "ko": "문의", "ar": "تواصل معنا", "hi": "संपर्क",
    "id": "Kontak", "ru": "Связаться с нами", "it": "Contatti", "tr": "İletişim",
}

def apply_static(html, lang):
    contact = (f'<p class="site-contact">{escape(CONTACT[lang])}: '
               f'<a href="mailto:{CONTACT_EMAIL}"><bdi>{CONTACT_EMAIL}</bdi></a></p>')
    html=html.replace("<!-- site-contact -->", contact)
    d={**MESSAGES[lang],"models":TEXT[lang]["label"],"challenges":CHALLENGE_COPY[lang][0]}
    html=re.sub(r'(<([a-z0-9]+)\b[^>]*\bdata-i18n="([^"]+)"[^>]*>)([^<]*)(</\2>)',
                lambda m: m[1]+escape(d[m[3]])+m[5] if m[3] in d else m[0],html)
    return re.sub(r'aria-label="[^"]*"(?=[^>]*\bdata-i18n-aria="([^"]+)")',
                lambda m:'aria-label="'+escape(d.get(m[1],m[1]))+'"',html)

PICKER = '''<label class="locale-switch" data-language-control hidden><span aria-hidden="true">◎</span>
<span class="locale-current" data-language-display aria-hidden="true">English</span>
<select data-language-select aria-label="Language" data-i18n-aria="language"><option value="auto" data-i18n="auto">Use device language</option></select></label>'''

RIGHTS_TEXT={}
for line in """en|Games and images belong to their creators or rights holders. We link to original releases, do not distribute game files, and do not license screenshots as part of this site. Use the public GitHub form to correct credits or remove a link or screenshot. Do not include private information or documents.
zh-Hans|游戏及图片的权利归创作者或权利人所有。本平台只链接原版，不分发游戏文件；缩略图不属于本站开源许可。若要更正署名、移除链接或截图，请通过公开的 GitHub 表单提交，不要上传私人信息或证明文件。
zh-Hant|遊戲及圖片的權利歸創作者或權利人所有。本平台只連結原版，不散布遊戲檔案；縮圖不屬於本站開源授權。更正署名或移除連結、截圖請使用公開的 GitHub 表單，不要上傳私人資訊或證明文件。
es|Los juegos e imágenes pertenecen a sus autores o titulares. Enlazamos a los originales, no distribuimos archivos y la licencia del sitio no cubre las capturas. Usa el formulario público de GitHub para corregir créditos o retirar enlaces o imágenes. No publiques datos privados.
pt|Jogos e imagens pertencem a seus autores ou titulares. Indicamos os originais sem distribuir arquivos. A licença do site não cobre capturas. Use o formulário público do GitHub para corrigir créditos ou remover links ou imagens. Não envie informações privadas.
fr|Les jeux et images appartiennent à leurs auteurs ou ayants droit. Nous renvoyons aux originaux sans distribuer de fichiers ; les captures ne relèvent pas de la licence du site. Le formulaire public GitHub permet de corriger un crédit ou retirer un lien ou une image. N’y publiez pas de données privées.
de|Spiele und Bilder gehören ihren Urhebern oder Rechteinhabern. Wir verlinken die Originale, verteilen keine Spieldateien und lizenzieren keine Screenshots. Über das öffentliche GitHub-Formular kannst du Angaben korrigieren oder Links und Bilder entfernen lassen. Keine privaten Daten hochladen.
ja|ゲームと画像の権利は作者または権利者に帰属します。オリジナル版にリンクし、ゲームファイルは配布しません。スクリーンショットはサイトのライセンスに含まれません。クレジットの訂正や削除は公開 GitHub フォームから申請し、個人情報は記載しないでください。
ko|게임과 이미지는 제작자 또는 권리자에게 속합니다. 원본에 링크할 뿐 게임 파일을 배포하지 않으며 스크린샷은 사이트 라이선스에 포함되지 않습니다. 표기 수정이나 링크·이미지 삭제는 공개 GitHub 양식으로 요청하고 개인정보는 올리지 마세요.
ar|الألعاب والصور ملك لمبدعيها أو لأصحاب الحقوق. نربط بالإصدارات الأصلية ولا نوزّع ملفات اللعبة، ولا يشمل ترخيص الموقع لقطات الشاشة. استخدم نموذج GitHub العام لتصحيح النسبة أو إزالة رابط أو صورة، ولا تنشر معلومات خاصة.
hi|गेम और चित्र उनके निर्माताओं या अधिकारधारकों के हैं। हम मूल गेम से लिंक करते हैं, फ़ाइलें नहीं बाँटते; स्क्रीनशॉट साइट के लाइसेंस में शामिल नहीं हैं। श्रेय सुधारने या लिंक या चित्र हटाने के लिए सार्वजनिक GitHub फ़ॉर्म इस्तेमाल करें। निजी जानकारी साझा न करें।
id|Game dan gambar milik pembuat atau pemegang haknya. Kami menautkan rilis asli tanpa membagikan berkas game; tangkapan layar tidak termasuk lisensi situs. Gunakan formulir publik GitHub untuk memperbaiki kredit atau menghapus tautan atau gambar. Jangan kirim informasi pribadi.
ru|Игры и изображения принадлежат авторам или правообладателям. Мы даём ссылки на оригиналы, не распространяем игровые файлы и не включаем снимки в лицензию сайта. Для исправления авторства или удаления ссылки или изображения заполните публичную форму GitHub. Не публикуйте личные данные.
it|Giochi e immagini appartengono agli autori o ai titolari dei diritti. Rimandiamo agli originali senza distribuire file di gioco; gli screenshot non sono coperti dalla licenza del sito. Usa il modulo pubblico GitHub per correggere i crediti o rimuovere link o immagini. Non pubblicare dati privati.
tr|Oyunlar ve görseller yapımcılarına veya hak sahiplerine aittir. Orijinal sürümlere bağlantı verir, oyun dosyalarını dağıtmayız; ekran görüntüleri site lisansına dahil değildir. Atıf düzeltmek veya bağlantı ya da görsel kaldırmak için herkese açık GitHub formunu kullan. Özel bilgi paylaşma.""".splitlines():
    k,v=line.split("|",1); RIGHTS_TEXT[k]=v

# Moving, building and light-routing hints used by the current catalog.
CONTROL = {}
for row in """en|Move|Build|Dash|Mirror|Abilities|Click to move.|Select a building and click lit ground.|Drag with a mouse or finger to redirect the light.
zh-Hans|移动|建造|冲刺|镜面|技能|点击目的地移动。|选择建筑，点击发光地面放置。|用鼠标或手指拖动镜子，改变光线方向。
zh-Hant|移動|建造|衝刺|鏡面|技能|點選目的地移動。|選擇建築，點選發光地面放置。|用滑鼠或手指拖動鏡子，改變光線方向。
es|Moverse|Construir|Esprintar|Espejo|Habilidades|Haz clic para moverte.|Elige un edificio y pulsa un suelo iluminado.|Arrastra el espejo para desviar la luz.
pt|Mover|Construir|Avançar|Espelho|Habilidades|Clique para se mover.|Escolha uma construção e clique no chão iluminado.|Arraste o espelho para redirecionar a luz.
fr|Se déplacer|Construire|Foncer|Miroir|Compétences|Cliquez pour vous déplacer.|Choisissez un bâtiment et cliquez sur un sol éclairé.|Faites glisser le miroir pour dévier la lumière.
de|Bewegen|Bauen|Sprint|Spiegel|Fähigkeiten|Klicke, um dich zu bewegen.|Wähle ein Gebäude und klicke auf beleuchteten Boden.|Ziehe den Spiegel, um das Licht umzulenken.
ja|移動|建設|ダッシュ|鏡|スキル|クリックして移動。|建物を選び、光っている地面をクリック。|鏡をドラッグして光の向きを変える。
ko|이동|건설|돌진|거울|기술|클릭한 위치로 이동합니다.|건물을 고르고 빛나는 땅을 클릭하세요.|거울을 끌어 빛의 방향을 바꾸세요.
ar|الحركة|البناء|الاندفاع|المرآة|القدرات|انقر للانتقال.|اختر مبنى وانقر على أرض مضيئة.|اسحب المرآة لتغيير اتجاه الضوء.
hi|चलना|बनाना|तेज़ दौड़|शीशा|क्षमताएँ|चलने के लिए क्लिक करें।|इमारत चुनें और रोशन ज़मीन पर क्लिक करें।|रोशनी मोड़ने के लिए शीशा खींचें।
id|Bergerak|Membangun|Melaju|Cermin|Kemampuan|Klik untuk bergerak.|Pilih bangunan lalu klik tanah yang menyala.|Seret cermin untuk mengarahkan cahaya.
ru|Движение|Строительство|Рывок|Зеркало|Способности|Щёлкните для перемещения.|Выберите здание и щёлкните по освещённой земле.|Перетащите зеркало, чтобы направить свет.
it|Muoversi|Costruire|Scatto|Specchio|Abilità|Fai clic per muoverti.|Scegli un edificio e fai clic su un terreno illuminato.|Trascina lo specchio per deviare la luce.
tr|Hareket|İnşa|Atılma|Ayna|Yetenekler|Hareket etmek için tıkla.|Yapı seç ve aydınlık zemine tıkla.|Işığı yönlendirmek için aynayı sürükle.""".splitlines():
    lang,m,b,d,refl,a,click,lit,mirror=row.split("|")
    CONTROL[lang]={
        "labels":dict(zip(("Move","Build","Dash","Mirror","Abilities"),(m,b,d,refl,a))),
        "notes":{"Click to move.":click,"Select a building and click lit ground.":lit,
            "Drag with the mouse or a finger to redirect the light.":mirror,
            "WASD or arrow keys.":"W · A · S · D / ↑ ↓ ← →","Space.":"␣ Space",
            "Use Q, W, E and R.":"Q · W · E · R","Keys 1–8, then click to place.":"1–8 → 🖱"}
    }
