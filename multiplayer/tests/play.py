"""Start isolated demo servers and drive two Chromium contexts per game."""
import re
import subprocess
import os
import shutil
from pathlib import Path
from time import monotonic

from playwright.sync_api import sync_playwright, expect

output = Path(os.environ.get('SHELF_EVIDENCE', '/tmp/shelf-evidence'))
output.mkdir(exist_ok=True, parents=True)
cases = [
    ('orbit', [0, 3, 1, 4, 2], '玩家 1 获胜！'),
    ('comet', [4, 0, 5, 1, 6], '玩家 1 获胜！'),
    ('lights', [2, 6], '合作成功！'),
]


def capture(page, name):
    assert page.evaluate('document.body.scrollWidth <= innerWidth')
    page.screenshot(path=output / (name + '.png'), full_page=True)


def play(browser, game, url, moves, result):
    errors = []
    a = browser.new_page(viewport={'width': 1190, 'height': 780})
    b = browser.new_page(viewport={'width': 390, 'height': 844}, has_touch=True)
    # Retain browser WebSocket handles solely to inject a transport interruption.
    a.add_init_script('''window.WebSocket = class extends WebSocket {
        constructor(...args) { super(...args); window.testSocket = this; }
    }''')
    for page in (a, b):
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.set_default_timeout(5000)
        page.goto(url)
        expect(page.locator('#board button')).to_have_count(9)
    capture(a, game + '-start')
    a.click('#match')
    expect(a.locator('#notice')).to_contain_text('寻找')
    a.click('#leave')
    expect(a.locator('#notice')).to_have_text('已取消。')
    before = monotonic()
    a.click('#create')
    expect(a.locator('#number')).to_have_text(re.compile('[0-9A-F]{8}'))
    created = monotonic() - before
    code = a.inner_text('#number')
    if game == 'orbit':
        b.goto(urls[1])
        b.fill('#code', code)
        b.click('form button')
        expect(b.locator('#notice')).to_contain_text('不存在')
        capture(b, 'cross-game')
        b.goto(url + '/#' + code)
        expect(b.locator('#code')).to_have_value(code)
    else:
        b.fill('#code', code)
    b.click('form button')
    expect(b.locator('#notice')).to_have_text('你是玩家 2')
    for i, index in enumerate(moves):
        actor = a if game == 'comet' or i % 2 == 0 else b
        cell = actor.locator('#board button').nth(index)
        cell.click() if actor == a else cell.tap()
        for page in (a, b):
            if game != 'lights':
                expect(page.locator('#board button').nth(index)).to_be_disabled()
            if game == 'comet':
                expect(page.locator('#one')).to_contain_text('· ' + str(i + 1))
            elif game == 'orbit':
                expect(page.locator('#board button').nth(index)).to_have_text('×' if i % 2 else '○')
            else:
                expect(page.locator('#board button.lit')).to_have_count(6 + 3 * i)
        if i == 0:
            a.evaluate('testSocket.close()')
            expect(b.locator('#hint')).to_have_text('等候重新连接')
            capture(a, game + '-disconnect')
            a.click('#resume')
            expect(a.locator('#notice')).to_have_text('你是玩家 1')
            expect(a.locator('#number')).to_have_text(code)
            expect(b.locator('#hint')).not_to_have_text('等候重新连接')
    for page, name in [(a, 'desktop'), (b, 'touch')]:
        expect(page.locator('#hint')).to_have_text(result)
        capture(page, game + '-' + name)
    a.click('#leave')
    expect(b.locator('#lobby')).to_be_visible()
    a.click('#match')
    expect(a.locator('#notice')).to_contain_text('寻找')
    b.click('#match')
    expect(a.locator('#notice')).to_contain_text('你是玩家')
    expect(b.locator('#notice')).to_contain_text('你是玩家')
    assert a.inner_text('#number') == b.inner_text('#number')
    a.locator('#board button:enabled').first.click()
    expect(b.locator('#one') if game == 'comet' else b.locator('#hint')).to_contain_text(
        '· 1' if game == 'comet' else '轮到你')
    b.click('#leave')
    expect(a.locator('#lobby')).to_be_visible()
    a.context.close()
    b.context.close()
    assert not errors, errors
    print(f'{game}: private, disconnect, replay, result, cancel, match, play OK. Create incl. UI {created*1000:.0f} ms')


def exercise(urls, playwright):
    browser = playwright.chromium.launch(executable_path=shutil.which('chromium'), args=['--no-proxy-server'])
    print('Chromium', browser.version)
    for idx, (game, moves, result) in enumerate(cases):
        play(browser, game, urls[idx], moves, result)
    browser.close()


if __name__ == '__main__':
    with subprocess.Popen(['node', 'local.mjs', 'demo'], stdout=subprocess.PIPE, text=True) as servers:
        try:
            urls = [servers.stdout.readline().strip() for _ in cases]
            assert all(u.startswith('http://') for u in urls), urls
            with sync_playwright() as playwright:
                exercise(urls, playwright)
        finally:
            servers.terminate()
