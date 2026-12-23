"""Open two isolated local players using the lab's ephemeral TLS public key."""
import base64
import hashlib
import os
from pathlib import Path
import shutil
import subprocess
from playwright.sync_api import sync_playwright

HOME = 'https://id.localhost:8790/'


def browser_options(state):
    key = subprocess.check_output(['openssl', 'x509', '-in', state/'cert.pem', '-pubkey', '-noout'])
    der = subprocess.check_output(['openssl', 'pkey', '-pubin', '-outform', 'der'], input=key)
    pin = base64.b64encode(hashlib.sha256(der).digest()).decode()
    return dict(executable_path=shutil.which('chromium'),
                args=['--no-proxy-server', '--ignore-certificate-errors-spki-list=' + pin])


if __name__ == '__main__':
    root = Path(os.environ.get('SHELF_STATE', '.local')).resolve()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(headless=False, **browser_options(root))
        for _ in range(2):
            page = browser.new_page(no_viewport=True)
            page.goto(HOME)
        input('已打开两个独立玩家窗口，按 Enter 结束体验。')
        browser.close()
