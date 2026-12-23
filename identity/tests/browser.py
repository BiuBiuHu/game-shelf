"""Local HTTPS end-to-end checks. Uses only a pinned, ephemeral test certificate."""
from contextlib import contextmanager
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
from time import monotonic

from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from open_lab import HOME, browser_options
evidence = Path(os.getenv('SHELF_EVIDENCE', ROOT / '.local/evidence')).resolve()
evidence.mkdir(mode=0o700, parents=True, exist_ok=True)
os.environ['SHELF_EVIDENCE'] = str(evidence)
sys.path.insert(0, str(ROOT.parent / 'multiplayer/tests'))
import play


@contextmanager
def server(state, disabled=False):
    env = dict(os.environ, SHELF_STATE=str(state), SHELF_DISABLE_ACCOUNT=str(int(disabled)))
    with subprocess.Popen(['node', 'local.mjs'], cwd=ROOT, env=env, stdout=subprocess.PIPE, text=True) as proc:
        try:
            line = proc.stdout.readline()
            assert line.startswith('Ready'), 'local server startup failed'
            yield browser_options(state)
        finally:
            proc.terminate()
            proc.wait(timeout=20)


def act(page, name):
    page.locator('[data-act="'+name+'"]:visible').last.click()


def home(page):
    page.goto(HOME)
    expect(page.locator('article')).to_have_count(3)


def login(page, provider, who='a'):
    act(page,'account')
    act(page,'auth:'+provider)
    page.locator('[name=who][value='+who+']').click()
    expect(page.locator('#account')).to_have_text('登录' if who=='cancel' else '星野')
    expect(page.locator('article')).to_have_count(3)


def data(page):
    return page.evaluate("fetch('/v1/me').then(r=>r.json())")


def review(*args):
    return json.loads(subprocess.check_output(['node','operator.mjs',*args],cwd=ROOT,
                         env=dict(os.environ,SHELF_STATE=str(state))))


def maker(page):
    act(page,'studio')
    page.fill('[name=note]','原创作品，测试授权')
    page.click('#apply button')
    expect(page.locator('#projects')).to_have_attribute('data-role','pending')
    artist=next(p for p in review('list')['people'] if p['role']=='pending')
    review('grant',artist['id'],'已核验原创说明，可提交作品包。')
    act(page,'refresh')
    act(page,'draft')
    page.fill('[name=title]','星球旅行')
    page.click('#draft button')
    page.locator('[data-act^="upload:"]').click()
    page.set_input_files('[type=file]',ROOT.parent/'hosting/fixtures/tap-stars.html')
    page.fill('[name=rights]','本地原创测试素材')
    page.click('#upload button')
    expect(page.locator('#projects')).to_contain_text('待审核')
    pending=review('list')['pending']
    assert len(pending)==1 and pending[0]['owner']==artist['id']
    review('approve',pending[0]['id'],'测试许可已核验，尚未公开发布。')
    act(page,'refresh')
    expect(page.locator('#projects')).to_contain_text('审核通过')
    play.capture(page,'creator-approved')
    review('revoke',artist['id'],'end of test')
    act(page,'refresh')
    expect(page.locator('#projects')).to_have_attribute('data-role','revoked')
    expect(page.locator('[data-act=draft]')).to_have_count(0)
    act(page,'home')
    print('creator: application, private CLI grant, file intake, review and withdrawal OK')


def paired(page, peer, origin):
    page.add_init_script('''window.WebSocket = class extends WebSocket {
      constructor(...a){super(...a);window.lastSocket=this}
    }''')
    act(page,'invite:orbit')
    expect(page.locator('#number')).to_have_text(play.re.compile('[0-9A-F]{8}'))
    assert page.url==origin+'/'
    code=page.inner_text('#number')
    peer.goto(origin+'/#'+code)
    expect(peer.locator('#code')).to_have_value(code)
    peer.locator('form button').click()
    expect(peer.locator('#notice')).to_have_text('你是玩家 2')
    page.locator('#board button').first.click()
    expect(peer.locator('#board button').first).to_have_text('○')
    page.evaluate('lastSocket.close()')
    expect(peer.locator('#hint')).to_have_text('等候重新连接')
    page.click('#resume')
    expect(page.locator('#notice')).to_have_text('你是玩家 1')
    expect(page.locator('#number')).to_have_text(code)
    expect(page.locator('#board button').first).to_have_text('○')
    play.capture(page,'member-restored')
    keys={c['name'] for c in page.context.cookies([origin])}
    assert '__Host-play' in keys and '__Host-gs' not in keys
    assert not page.evaluate('document.cookie')
    print('member invitation, guest peer, origin separation and authenticated resume OK')


with tempfile.TemporaryDirectory(prefix='gs-id-') as tmp,sync_playwright() as pw:
    state=Path(tmp)
    profile=state/'profile'
    expect.set_options(timeout=12000)
    with server(state) as args:
        ctx=pw.chromium.launch_persistent_context(profile,**args,viewport={'width':1250,'height':900})
        a=ctx.pages[0]
        a.on("pageerror",lambda e:print("page error",e.name))
        a.on("response",lambda r:print("status",r.status) if r.status>=400 else None)
        home(a)
        play.capture(a,'game-room')
        urls=[g['origin'] for g in data(a)['games']]
        act(a,'play:lights')
        expect(a.locator('#board button')).to_have_count(9)
        home(a)
        expect(a.locator('#recent')).to_contain_text('星灯搭档')
        login(a,'google','cancel')
        expect(a.locator('#recent')).to_contain_text('星灯搭档')
        login(a,'google')
        assert data(a)['recent']==['lights']
        assert all(c['httpOnly'] and c['secure'] for c in ctx.cookies())
        ctx.close()
        print('guest launch, cancel and upgrade OK')
        ctx=pw.chromium.launch_persistent_context(profile,**args)
        a=ctx.pages[0]
        a.on("pageerror",lambda e:print("page error",e.name))
        a.on("response",lambda r:print("status",r.status) if r.status>=400 else None)
        home(a)
        expect(a.locator('#account')).to_have_text('星野')
        assert data(a)['recent']==['lights']
        maker(a)
        browser=pw.chromium.launch(**args)
        print('Chromium',browser.version)
        guest=browser.new_context(viewport={'width':390,'height':844},has_touch=True).new_page()
        home(guest)
        play.capture(guest,'mobile')
        act(guest,'play:comet')
        expect(guest.locator('#board button')).to_have_count(9)
        home(guest)
        login(guest,'google')
        expect(guest.locator('dialog')).to_contain_text('彗星猎手')
        guest.screenshot(path=evidence/'history-import.png')
        act(guest,'import:yes')
        expect(guest.locator('#recent .row')).to_have_count(2)
        home(a)
        assert set(data(a)['recent'])=={'lights','comet'}
        act(guest,'account')
        act(guest,'logout')
        expect(guest.locator('#account')).to_have_text('登录')
        login(guest,'github')
        assert data(guest)['recent']==[]
        print('cold start, import, logout, same display name and provider isolation OK')
        # A guest seat must survive a separate tab signing into the hub.
        act(guest,'account')
        act(guest,'logout')
        expect(guest.locator('#account')).to_have_text('登录')
        paired(a,guest,urls[0])
        tab=guest.context.new_page()
        home(tab)
        login(tab,'github')
        guest.locator('#board button').nth(1).tap()
        expect(a.locator('#board button').nth(1)).to_have_text('×')
        print('guest game preserved after another tab signed in')
        act(tab,'play:lights')
        expect(tab.locator('#board button')).to_have_count(9)
        assert any(c['name']=='__Host-play' for c in tab.context.cookies([urls[2]]))
        tab.close()
        manager=ctx.new_page()
        home(manager)
        act(manager,'account')
        act(manager,'logout')
        expect(manager.locator('#account')).to_have_text('登录')
        start=monotonic()
        expect(a.locator('#notice')).to_have_text('连接已关闭，请重新进入。',timeout=60000)
        assert a.evaluate('lastSocket.readyState')==3
        print('revoked live socket closed in',round(monotonic()-start,1),'s')
        home(a)
        act(a,'invite:orbit')
        expect(a.locator('#number')).to_have_text(play.re.compile('[0-9A-F]{8}'))
        a.click('#leave')
        ctx.close()
        guest.context.close()
        play.urls=urls
        for i,(game,moves,result) in enumerate(play.cases):
            play.play(browser,game,urls[i],moves,result)
        browser.close()
    with server(state,True) as args:
        browser=pw.chromium.launch(**args)
        a=browser.new_page()
        home(a)
        assert not data(a)['enabled']
        assert any(u['role']=='revoked' for u in review('list')['people'])
        a.goto(urls[0]+'/')
        a.click('#create')
        expect(a.locator('#number')).to_have_text(play.re.compile('[0-9A-F]{8}'))
        browser.close()
        print('local D1 persistence, disabled account and direct guest play OK')
