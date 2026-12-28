"""Curated race comparisons and localized device/requirements labels."""
SOURCE="https://viktorkav.com.br/apoio/uno-com-escada/"
ROUTE="ai-racing-game-comparison/"
LIGHT_MOBILE_URL="https://viktorkav.com.br/apoio/uno-com-escada/astra-6-3/mobile/?modo=leve"
SLUGS=("uno-serra-da-mata","uno-circuito-da-serra","uno-serra-do-lume","uno-serra-do-sol")
RACE_COPY={}
for row in """en|Same AI racing brief, four playable circuits|Victor Cavalcante gave four models the same brief: a browser circuit racer with a ladder on a 1996 Fiat Uno. They made different tracks and ran with different settings, so this is a side-by-side playtest, not a lap-time ranking. On a phone, start with the GPT‑6.3 Astra touch build. On a computer, try the same routine in each version: first corner, handbrake turn, then change camera.|Original menus are in Portuguese. Desktop requires WebGPU; the creator provides a lighter WebGL 2 Android edition for Serra do Sol. Phone play has not been independently tested.
zh-Hans|同一个赛车题，四条赛道：GPT 与 Claude 原版试玩|巴西创作者 Victor Cavalcante 给四个模型同一个赛车任务：做一款让 1996 年 Fiat Uno 顶着梯子跑山地赛道的浏览器游戏。四款的赛道和测试设置不同，不拿圈速给模型排名。手机先试 GPT‑6.3 Astra 的触屏版；电脑可以用同一套动作体验：过第一个弯、拉一次手刹、切一次镜头。|原版菜单为葡萄牙语。电脑需要支持 WebGPU 的浏览器；作者另提供 Serra do Sol 的 Android WebGL 2 轻量版，手机未独立实测。
zh-Hant|同一個賽車題，四條賽道：GPT 與 Claude 原版試玩|Victor Cavalcante 給四個模型同一個任務：讓 1996 年 Fiat Uno 頂著梯子在瀏覽器裡跑山路。四款賽道及測試設定不同，不用圈速替模型排名。手機先試 GPT‑6.3 Astra 的觸控版；電腦可比較過彎、手煞車和鏡頭。|原版選單為葡萄牙語。電腦需要 WebGPU；作者另提供 Serra do Sol 的 Android WebGL 2 輕量版，手機未獨立實測。
es|Una misma consigna de carreras, cuatro circuitos jugables|Victor Cavalcante pidió a cuatro modelos un juego para conducir un Fiat Uno de 1996 con una escalera en el techo. Los circuitos y ajustes son distintos, no una clasificación por vuelta. En el móvil, prueba la edición táctil de GPT‑6.3 Astra.|Los menús están en portugués. En PC se requiere WebGPU; el autor ofrece una edición ligera WebGL 2 para Android de Serra do Sol. Móvil no verificado de forma independiente.
pt|O mesmo pedido de corrida, quatro circuitos jogáveis|Victor Cavalcante deu a quatro modelos o mesmo pedido: um jogo de corrida com um Fiat Uno 1996 e uma escada no teto. Pistas e configurações são diferentes, então não compare os tempos de volta como ranking. No celular, experimente a edição tátil do GPT‑6.3 Astra.|Menus em português. No PC, é necessário WebGPU; o autor oferece o modo leve WebGL 2 de Serra do Sol para Android. Celular ainda não testado de forma independente.
fr|Même défi de course, quatre circuits jouables|Victor Cavalcante a demandé à quatre modèles un jeu de course avec une Fiat Uno de 1996 portant une échelle. Les circuits et réglages diffèrent : ce n’est pas un classement au chrono. Sur mobile, essayez la version tactile de GPT‑6.3 Astra.|Menus en portugais. WebGPU requis sur PC ; l’auteur propose une version légère WebGL 2 de Serra do Sol pour Android. Mobile non testé indépendamment.
de|Gleiche Rennspiel-Aufgabe, vier spielbare Strecken|Victor Cavalcante gab vier Modellen dieselbe Aufgabe: ein Browserspiel mit einem Fiat Uno von 1996 und einer Leiter auf dem Dach. Strecken und Einstellungen sind verschieden; das ist keine Rundenzeit-Wertung. Mobil eignet sich die Touch-Version von GPT‑6.3 Astra.|Menüs auf Portugiesisch. PC benötigt WebGPU; der Autor bietet eine leichtere WebGL-2-Version von Serra do Sol für Android an. Mobil nicht unabhängig getestet.
ja|同じレースゲームの課題、遊べる4つのコース|Victor Cavalcante は4つのモデルに、屋根に梯子を積んだ1996年型 Fiat Uno のブラウザーレースを依頼しました。コースも設定も異なるため、ラップタイムの順位付けではありません。スマホには GPT‑6.3 Astra のタッチ版があります。|メニューはポルトガル語。PCはWebGPUが必要。作者はSerra do SolのAndroid向けWebGL 2軽量版を提供。スマホでの独立検証は未実施。
ko|같은 레이싱 과제, 플레이할 수 있는 네 개의 트랙|Victor Cavalcante는 네 모델에 지붕에 사다리를 얹은 1996년형 Fiat Uno로 달리는 브라우저 게임을 요청했습니다. 트랙과 설정이 달라 랩타임 순위 비교가 아닙니다. 모바일은 GPT‑6.3 Astra 터치 버전을 이용하세요.|메뉴는 포르투갈어입니다. PC는 WebGPU가 필요하며 제작자는 Serra do Sol의 Android WebGL 2 경량판을 제공합니다. 모바일 독립 테스트 미실시.
ar|طلب سباق واحد وأربع حلبات قابلة للعب|طلب فيكتور كافالكانتي من أربعة نماذج صنع لعبة متصفح بسيارة Fiat Uno موديل 1996 تحمل سلّمًا. الحلبات والإعدادات مختلفة، وليست مقارنة بأزمنة اللفات. للهاتف نسخة لمس من GPT‑6.3 Astra.|القوائم بالبرتغالية. يتطلب الكمبيوتر WebGPU؛ يوفر المؤلف نسخة Android أخف من Serra do Sol بتقنية WebGL 2. الهاتف لم يُختبر مستقلاً.
hi|रेसिंग की एक ही चुनौती, चार खेलने योग्य ट्रैक|विक्टर कावलकांते ने चार मॉडलों से छत पर सीढ़ी लगी 1996 Fiat Uno का ब्राउज़र रेसिंग गेम बनाने को कहा। ट्रैक और सेटिंग अलग हैं, इसलिए यह लैप-टाइम रैंकिंग नहीं है। फ़ोन पर GPT‑6.3 Astra का टच संस्करण आज़माएँ।|मेन्यू पुर्तगाली में हैं। PC पर WebGPU चाहिए; निर्माता ने Serra do Sol के लिए Android का हल्का WebGL 2 संस्करण दिया है। मोबाइल का स्वतंत्र परीक्षण नहीं हुआ।
id|Satu brief balap, empat sirkuit yang bisa dimainkan|Victor Cavalcante meminta empat model membuat game balap browser dengan Fiat Uno 1996 beratap tangga. Sirkuit dan setelannya berbeda, jadi ini bukan peringkat waktu putaran. Di ponsel, coba versi sentuh GPT‑6.3 Astra.|Menu berbahasa Portugis. PC memerlukan WebGPU; kreator menyediakan versi ringan WebGL 2 Serra do Sol untuk Android. Ponsel belum diuji secara independen.
ru|Одно задание для гонок: четыре трассы|Виктор Кавалканте попросил четыре модели сделать браузерную гонку на Fiat Uno 1996 года с лестницей на крыше. Трассы и условия разные, это не рейтинг времени круга. Для телефона есть сенсорная версия GPT‑6.3 Astra.|Меню на португальском. На ПК нужен WebGPU; автор предлагает облегчённую версию Serra do Sol на WebGL 2 для Android. Телефоны независимо не проверены.
it|Stessa sfida di corse, quattro circuiti giocabili|Victor Cavalcante ha chiesto a quattro modelli una gara su browser con una Fiat Uno del 1996 e una scala sul tetto. Circuiti e impostazioni diversi non permettono una classifica dei tempi. Sul telefono prova l’edizione touch di GPT‑6.3 Astra.|Menu in portoghese. Su PC serve WebGPU; l’autore offre una versione leggera WebGL 2 di Serra do Sol per Android. Mobile non testato indipendentemente.
tr|Aynı yarış görevi, oynanabilir dört pist|Victor Cavalcante dört modelden çatısında merdiven olan 1996 Fiat Uno ile bir tarayıcı yarışı istedi. Pistler ve ayarlar farklı, bu yüzden tur süresi sıralaması değil. Telefonda GPT‑6.3 Astra dokunmatik sürümünü dene.|Menüler Portekizce. PC için WebGPU gerekir; yapımcı Serra do Sol için Android WebGL 2 hafif sürümü sunuyor. Telefon bağımsız olarak denenmedi.""".splitlines():
    lang,*copy=row.split("|")
    RACE_COPY[lang]=copy

RACE_LABEL={}
for row in """zh-Hans|同题赛车对比|山地赛道|键盘与手柄|公路赛车|860 米赛道，三种镜头|1.3 公里赛道，另有触屏版
zh-Hant|同題賽車對比|山地賽道|鍵盤與手把|公路賽車|860 公尺賽道，三種鏡頭|1.3 公里賽道，另有觸控版
es|Comparación de carreras|Circuito de montaña|Teclado y mando|Carrera de circuito|860 m, tres cámaras|1,3 km, edición táctil
pt|Comparação de corridas|Circuito de montanha|Teclado e controle|Corrida em circuito|860 m, três câmeras|1,3 km, edição tátil
fr|Comparatif de courses|Circuit de montagne|Clavier et manette|Course sur circuit|860 m, trois caméras|1,3 km, version tactile
de|Rennspiel-Vergleich|Bergstrecke|Tastatur und Controller|Rundstreckenrennen|860 m, drei Kameras|1,3 km, Touch-Version
ja|レースゲーム比較|山岳コース|キーボードとゲームパッド|周回レース|860 m、カメラ3種類|1.3 km、タッチ版あり
ko|레이싱 게임 비교|산악 서킷|키보드와 게임패드|서킷 레이싱|860m 코스, 카메라 3개|1.3km 코스, 터치 버전 제공
ar|مقارنة ألعاب السباق|حلبة جبلية|لوحة مفاتيح ووحدة تحكم|سباق حلبة|860 مترًا وثلاث كاميرات|1.3 كم ونسخة لمس
hi|रेसिंग गेम की तुलना|पहाड़ी ट्रैक|कीबोर्ड और गेमपैड|सर्किट रेस|860 मीटर, तीन कैमरे|1.3 किमी, टच संस्करण
id|Perbandingan game balap|Sirkuit pegunungan|Keyboard dan gamepad|Balap sirkuit|860 m, tiga kamera|1,3 km, edisi sentuh
ru|Сравнение гоночных игр|Горная трасса|Клавиатура и геймпад|Кольцевая гонка|860 м, три камеры|1,3 км, сенсорная версия
it|Confronto giochi di corse|Circuito di montagna|Tastiera e controller|Corsa su circuito|860 m, tre telecamere|1,3 km, versione touch
tr|Yarış oyunu karşılaştırması|Dağ pisti|Klavye ve gamepad|Pist yarışı|860 m, üç kamera|1,3 km, dokunmatik sürüm""".splitlines():
    lang,*copy=row.split("|")
    RACE_LABEL[lang]=copy
