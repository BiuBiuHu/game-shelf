"""Run the actual pilot HTML in Chromium. Provider consent and Access are offline fixtures."""
from pathlib import Path
import os
import subprocess
import sys
import tempfile
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from open_lab import browser_options

evidence = Path(os.getenv('SHELF_EVIDENCE', ROOT / '.local/pilot')).resolve()
evidence.mkdir(parents=True, exist_ok=True)
with tempfile.TemporaryDirectory() as tmp, sync_playwright() as pw:
    state = Path(tmp)
    subprocess.run(['openssl','req','-new','-newkey','rsa:2048','-nodes','-x509','-days','1','-subj',
                    '/CN=127.0.0.1','-keyout', state/'key.pem','-out', state/'cert.pem'], check=True,stderr=subprocess.DEVNULL)
    proc = subprocess.Popen(['node','tests/pilot-server.mjs',tmp],cwd=ROOT,stdout=subprocess.PIPE,text=True)
    try:
        home=proc.stdout.readline().strip()
        assert home.startswith('https://127.0.0.1:')
        args=browser_options(state)
        args['args'].append('--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1')
        for name,width in [('Google',1200),('GitHub',390)]:
            def launch():
                ctx=pw.chromium.launch_persistent_context(state/name,**args,viewport={'width':width,'height':820},has_touch=width==390)
                page=ctx.pages[0]
                page.goto(home)
                return ctx,page
            ctx,p=launch()
            def snap(label):
                assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
                p.screenshot(path=evidence/(name+'-'+label+'.png'))
            def me():
                view = ctx.new_page()
                try:
                    response = view.goto(home + 'v1/me')
                    assert response.status == 200
                    return response.json()['user']
                finally:
                    view.close()
            snap('start')
            ctx.add_cookies([dict(name='simulate',value='cancel',url=home)])
            p.get_by_text('使用 '+name+' 登录').click()
            expect(p.get_by_role('status')).to_contain_text('已取消',timeout=4000)
            assert me() is None
            snap('cancel')
            ctx.clear_cookies(name='simulate')
            p.get_by_text('使用 '+name+' 登录').click()
            expect(p.get_by_role('heading')).to_have_text('登录成功')
            user=me()
            assert user['provider']==name.lower()
            assert not p.evaluate('document.cookie || localStorage.length || sessionStorage.length')
            ctx.close()
            ctx,p=launch()
            assert me()==user
            expect(p.locator('p')).to_contain_text(user['player'])
            snap('restored')
            p.get_by_text('退出登录').click()
            expect(p.get_by_role('status')).to_contain_text('已退出')
            assert me() is None
            snap('logout')
            ctx.close()
            print(name,width,'cancel, login, cold start, player match and logout OK')
    finally:
        proc.terminate()
        proc.wait(timeout=15)
