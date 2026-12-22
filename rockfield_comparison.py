"""The two Round 1 browser builds paired by their original publisher."""

ROUTE = "rockfield-3d-model-comparison/"
SLUGS = ("rockfield-3d-astra", "rockfield-3d")
SOURCE = "https://gameslop.live/astra-6-3-vs-opus-5-6/"
COPY = {}
ROWS = """
en|ROCKFIELD 3D: GPT-6.3 Astra vs Claude Opus 5.6|GameSlop used the same brief and test harness for both asteroid games. Collect three flux shards for triple fire in Astra; try the random warp in Opus. Both originals were tested on desktop. The runs were on different dates and neither is a ranking of the models.
zh-Hans|岩群突围 3D：GPT-6.3 Astra 对比 Claude Opus 5.6|GameSlop 用同一提示词和测试流程制作了两版小行星游戏。Astra 版集齐三枚碎片可三连发，Opus 版能随机跃迁。两个原版都在电脑上实测过；制作日期不同，不代表模型排名。
zh-Hant|岩群突圍 3D：GPT-6.3 Astra 對比 Claude Opus 5.6|GameSlop 用相同提示詞與測試流程製作兩版小行星遊戲。Astra 版集齊三枚碎片可三連發，Opus 版能隨機躍遷。兩個原版都在電腦上實測過；製作日期不同，不代表模型排名。
es|ROCKFIELD 3D: GPT-6.3 Astra frente a Claude Opus 5.6|GameSlop usó el mismo encargo y sistema de pruebas. Juega en ordenador: recoge tres fragmentos para el disparo triple en Astra y prueba el salto aleatorio en Opus. Las fechas difieren; no es un ranking de modelos.
pt|ROCKFIELD 3D: GPT-6.3 Astra contra Claude Opus 5.6|A GameSlop usou o mesmo enunciado e processo de teste. No PC, junte três fragmentos para o disparo triplo no Astra e experimente o salto aleatório no Opus. As datas são diferentes; não é um ranking de modelos.
fr|ROCKFIELD 3D : GPT-6.3 Astra face à Claude Opus 5.6|GameSlop a utilisé la même consigne et le même dispositif de test. Sur ordinateur, ramassez trois fragments pour le tir triple dans Astra et essayez le saut aléatoire dans Opus. Les dates diffèrent ; ce n’est pas un classement.
de|ROCKFIELD 3D: GPT-6.3 Astra gegen Claude Opus 5.6|GameSlop nutzte dieselbe Aufgabe und Testumgebung. Sammle am PC in Astra drei Splitter für Dreifachschüsse und probiere in Opus den Zufallssprung. Die Läufe fanden an verschiedenen Tagen statt; das ist keine Rangliste.
ja|ROCKFIELD 3D：GPT-6.3 Astra と Claude Opus 5.6 を比較|GameSlop は同じお題とテスト手順を使いました。PC で Astra 版の破片を3つ集めて三連射し、Opus 版のランダムワープも試しましょう。実施日は異なり、モデルの順位付けではありません。
ko|ROCKFIELD 3D: GPT-6.3 Astra와 Claude Opus 5.6 비교|GameSlop은 같은 프롬프트와 테스트 절차를 사용했습니다. PC에서 Astra 버전의 파편 세 개를 모아 삼중 사격을 하고, Opus 버전의 무작위 워프를 써 보세요. 제작 날짜가 달라 모델 순위로 볼 수 없습니다.
ar|ROCKFIELD 3D: مقارنة GPT-6.3 Astra وClaude Opus 5.6|استخدمت GameSlop التعليمات وإجراءات الاختبار نفسها. على الحاسوب، اجمع ثلاث شظايا للإطلاق الثلاثي في Astra وجرّب القفز العشوائي في Opus. أُجريت التجارب في تواريخ مختلفة؛ هذا ليس ترتيبًا للنماذج.
hi|ROCKFIELD 3D: GPT-6.3 Astra और Claude Opus 5.6 की तुलना|GameSlop ने एक ही निर्देश और परीक्षण प्रक्रिया अपनाई। कंप्यूटर पर Astra में तिहरे शॉट के लिए तीन टुकड़े जुटाएँ और Opus में बेतरतीब छलाँग आज़माएँ। दोनों अलग तारीखों पर बने; यह मॉडलों की रैंकिंग नहीं है।
id|ROCKFIELD 3D: GPT-6.3 Astra vs Claude Opus 5.6|GameSlop memakai brief dan alur uji yang sama. Di PC, kumpulkan tiga pecahan untuk tembakan rangkap tiga di Astra dan coba lompatan acak di Opus. Tanggal pembuatan berbeda; ini bukan peringkat model.
ru|ROCKFIELD 3D: сравнение GPT-6.3 Astra и Claude Opus 5.6|GameSlop использовал одинаковое задание и процедуры проверки. На компьютере соберите три осколка для тройного выстрела в Astra и попробуйте случайный прыжок в Opus. Запуски были в разные дни; это не рейтинг моделей.
it|ROCKFIELD 3D: GPT-6.3 Astra contro Claude Opus 5.6|GameSlop ha usato la stessa consegna e procedura di test. Su PC, raccogli tre frammenti per il colpo triplo in Astra e prova il balzo casuale in Opus. Le prove risalgono a date diverse: non è una classifica dei modelli.
tr|ROCKFIELD 3D: GPT-6.3 Astra ve Claude Opus 5.6 karşılaştırması|GameSlop aynı görev ve test sürecini kullandı. Bilgisayarda Astra sürümünde üç parça toplayıp üçlü atışı, Opus sürümünde rastgele sıçramayı dene. Test tarihleri farklıdır; bu bir model sıralaması değildir.
"""
for row in ROWS.strip().splitlines():
    lang, title, summary = row.split("|")
    COPY[lang] = (title, summary)
