"""Localized editorial notes for a creator's two versions of the same game brief."""

ROUTE = "nightshift-model-comparison/"
SLUGS = ("nightshift-gemini", "nightshift-fable")
SOURCE = "https://lab.edizegemercan.com/posts/nightshift-gemini-4-carbon-vs-claude-fable-5-2/"
COPY = {}
for row in """en|NIGHTSHIFT: Gemini 4 Carbon vs Claude Fable 5.2|One rainy-highway brief, two playable browser racers from Ediz Ege Mercan. Try both side by side; the coding tools and settings differed, so this isn't a model benchmark.
zh-Hans|NIGHTSHIFT 同题对比：Gemini 4 Carbon 与 Claude Fable 5.2|Ediz Ege Mercan 用同一份雨夜赛车提示词做了两个可试玩版本。工具和推理设置不同，适合对比游戏体验，不是模型跑分。
zh-Hant|NIGHTSHIFT 同題對比：Gemini 4 Carbon 與 Claude Fable 5.2|Ediz Ege Mercan 用同一份雨夜賽車提示詞做了兩個可試玩版本。工具和推理設定不同，適合比較遊戲體驗，不是模型跑分。
es|NIGHTSHIFT: Gemini 4 Carbon frente a Claude Fable 5.2|Ediz Ege Mercan creó dos juegos de carreras con la misma consigna de carretera bajo la lluvia. Prueba ambos: usó herramientas y ajustes distintos, no es una prueba de rendimiento de modelos.
pt|NIGHTSHIFT: Gemini 4 Carbon contra Claude Fable 5.2|Ediz Ege Mercan criou dois jogos com o mesmo pedido de corrida em uma rodovia chuvosa. Jogue os dois: ferramentas e configurações diferentes, sem ranking de modelos.
fr|NIGHTSHIFT : Gemini 4 Carbon face à Claude Fable 5.2|Ediz Ege Mercan a créé deux jeux de course à partir de la même consigne. Essayez-les sur cette autoroute sous la pluie : les outils et réglages diffèrent, ce n’est pas un benchmark.
de|NIGHTSHIFT: Gemini 4 Carbon gegen Claude Fable 5.2|Ediz Ege Mercan hat aus derselben Aufgabe zwei Rennspiele für eine verregnete Autobahn gebaut. Probiere beide aus: Werkzeuge und Einstellungen unterscheiden sich, es ist kein Modell-Benchmark.
ja|NIGHTSHIFT 比較：Gemini 4 Carbon と Claude Fable 5.2|Ediz Ege Mercan は雨の高速道路を走るゲームを同じ指示で2つ作りました。両方を遊べます。ツールや設定が異なるため、モデルの性能試験ではありません。
ko|NIGHTSHIFT 비교: Gemini 4 Carbon과 Claude Fable 5.2|Ediz Ege Mercan이 같은 요청으로 빗속 고속도로 레이싱 게임 두 버전을 만들었습니다. 직접 비교해 보세요. 제작 도구와 설정이 달라 모델 성능 시험은 아닙니다.
ar|مقارنة NIGHTSHIFT: ‏Gemini 4 Carbon وClaude Fable 5.2|صنع Ediz Ege Mercan نسختين من لعبة سباق على طريق ممطر انطلاقًا من الطلب نفسه. جرّب اللعبتين؛ اختلاف الأدوات والإعدادات يعني أنها ليست مقارنة معيارية للنماذج.
hi|NIGHTSHIFT: Gemini 4 Carbon बनाम Claude Fable 5.2|Ediz Ege Mercan ने एक ही निर्देश से बरसाती हाईवे रेस के दो संस्करण बनाए। दोनों खेलें। इनके टूल और सेटिंग अलग हैं, इसलिए यह मॉडल की मानक परीक्षा नहीं है।
id|NIGHTSHIFT: Gemini 4 Carbon versus Claude Fable 5.2|Ediz Ege Mercan membuat dua game balap jalan tol saat hujan dari instruksi yang sama. Coba keduanya. Alat dan pengaturannya berbeda, jadi ini bukan tolok ukur model.
ru|NIGHTSHIFT: Gemini 4 Carbon против Claude Fable 5.2|Ediz Ege Mercan сделал две игры о гонке по мокрому шоссе по одному заданию. Сыграйте в обе: инструменты и настройки отличаются, это не тест производительности моделей.
it|NIGHTSHIFT: Gemini 4 Carbon contro Claude Fable 5.2|Ediz Ege Mercan ha creato due giochi di corse sotto la pioggia con la stessa consegna. Provali entrambi: strumenti e impostazioni diversi, non è un benchmark tra modelli.
tr|NIGHTSHIFT: Gemini 4 Carbon ve Claude Fable 5.2|Ediz Ege Mercan aynı istemden yağmurlu otoyol için iki yarış oyunu yaptı. İkisini de dene. Araçlar ve ayarlar farklı, bu bir model performans testi değil.""".splitlines():
    lang, title, intro = row.split("|")
    COPY[lang] = (title, intro)
