"""Build an integrated preview or add the production client to Pages."""
import argparse
import hashlib
import shutil
import subprocess
import sys
from pathlib import Path
from urllib.parse import urlsplit

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
sys.path.insert(0, str(ROOT))
from localization import LOCALES, apply_static
from site_header import site_header

parser = argparse.ArgumentParser()
parser.add_argument('--pages',action='store_true',help='Add account UI to the freshly built GitHub Pages output')
parser.add_argument('--origin', default='https://id.localhost:8790')
args = parser.parse_args()
origin = 'https://gameshelf.top' if args.pages else args.origin
u = urlsplit(origin)
if u.scheme != 'https' or u.path or u.query or u.fragment or u.username or u.password:
    parser.error('Expected an HTTPS origin')
if args.pages:
    out=ROOT/'_site'
    if not (out/'zh/index.html').is_file():
        parser.error("Build the catalog first")
else:
    out = HERE.parent / '.local' / ('site' if u.hostname=='id.localhost' else 'stage-site')
    if out.exists():
        shutil.rmtree(out)
    subprocess.run([sys.executable, 'build.py', '--out', str(out), '--base-url', origin], cwd=ROOT, check=True)
for file in ['account.js', 'account.css']:
    shutil.copyfile(HERE/file, out/file)
shutil.copyfile(HERE.parent/'web/art.js', out/'art.js')
client_version = hashlib.sha256((HERE/'account.js').read_bytes()).hexdigest()[:12]
client_file = f'account.{client_version}.js' if args.pages else 'account.js'
if args.pages:
    shutil.copyfile(HERE/'account.js', out/client_file)
# Keep Pages builds static. Only an explicitly integrated build loads the session client.
for lang, prefix in LOCALES.items():
    room = out / prefix / 'rooms'
    room.mkdir(exist_ok=True)
    variants = ''.join(f'<link rel="alternate" hreflang="{locale}" href="{origin}/{route}rooms/">' for locale, route in LOCALES.items())
    header = apply_static(site_header('../', '/', '1', lang=lang, seasonal=(out/prefix/'christmas-games/index.html').is_file()), lang)
    title = '联机游戏室' if lang.startswith('zh') else 'Multiplayer'
    (room/'index.html').write_text(f'''<!doctype html>
<html lang="{lang}" data-localized="{lang}" dir="{'rtl' if lang=='ar' else 'ltr'}">
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title} · Game Shelf</title>{variants}
<link rel="icon" href="/game-shelf-mark.svg"><link rel="stylesheet" href="/style.css">
<script defer src="/i18n.js"></script><body>{header}
<main class="wrap gs-rooms"><h1>{title}</h1><div id="gs-room-list"></div></main></body></html>''')
for page in out.rglob('index.html'):
    html = page.read_text()
    if '<header class="site-header">' not in html:
        raise ValueError(f'no shared header: {page}')
    if 'src="/account.' in html:
        continue
    html = html.replace('<title>', f'<link rel="stylesheet" href="/account.css"><script type="module" src="/{client_file}"></script><title>',1)
    page.write_text(html)
# Only repository-owned demos may be packaged here. No submissions or private state.
if u.hostname != 'id.localhost':
    sys.path.insert(0, str(ROOT/'multiplayer'))
    from fixtures import games
    game_root = HERE.parent/'.local'/'production-games' if args.pages else out
    if args.pages and game_root.exists():
        shutil.rmtree(game_root)
    if args.pages:
        (game_root/'privacy').mkdir(parents=True)
        shutil.copyfile(HERE/'privacy.html',game_root/'privacy/index.html')
    back = (origin if args.pages else '')+'/zh/rooms/'
    demo = ROOT/'multiplayer/demo'
    for n, (game, title, rule) in enumerate(games, 1):
        dest = game_root/'play'/game
        dest.mkdir(parents=True)
        html = (demo/'index.html').read_text()
        for k,v in dict(game=game, title=title, rule=rule, number=str(n)).items():
            html=html.replace('{{'+k+'}}',v)
        (dest/'index.html').write_text(html.replace('<span>本地联机测试</span>', f'<a href="{back}" style="color:inherit">返回游戏室</a>'))
        for src in (demo/'style.css',demo/'play.mjs',demo.parent/'shelf.mjs'):
            shutil.copyfile(src,dest/src.name)
    (game_root/'robots.txt').write_text("User-agent: *\nDisallow: /\n")
print('Integrated site', origin, out)
