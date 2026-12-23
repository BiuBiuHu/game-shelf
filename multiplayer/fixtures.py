"""Assemble only the three in-tree original examples. No user inputs are approved here."""
import json
from pathlib import Path
import sys
from zipfile import ZipFile

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here.parent / 'hosting'))
import hostctl

games = [('orbit', '星轨棋', '轮流落子，先连成一线获胜。'),
         ('comet', '彗星猎手', '抢先点亮彗星，先拿到 5 分获胜。'),
         ('lights', '星灯搭档', '轮流点击，切换该灯与上下左右的灯。一起点亮全部九盏星灯。')]


def prepare(root):
    for number, (game, title, rule) in enumerate(games, 1):
        html = (here / 'demo/index.html').read_text()
        for key, value in dict(game=game, title=title, rule=rule, number=str(number)).items():
            html = html.replace('{{' + key + '}}', value)
        package = root / (game + '.zip')
        with ZipFile(package, 'w') as z:
            z.writestr('index.html', html)
            for name in ('demo/style.css', 'demo/play.mjs', 'shelf.mjs'):
                z.write(here / name, Path(name).name)
        version = hostctl.intake(root, game, package, 'Game Shelf', 'Original local demo')
        hostctl.approve(root, game, version, 'Built-in synthetic fixture only')
        yield dict(game=game, version=version, port=8786 + number, online=True)


if __name__ == '__main__':
    print(json.dumps(list(prepare(Path(sys.argv[1])))))
