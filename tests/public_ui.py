"""Run against a local frontend with the API available."""
import os
from playwright.sync_api import sync_playwright

root = os.getenv('UI_URL', 'http://localhost:5173')
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    for width in [1510, 360]:
        page = browser.new_page(viewport={'width': width, 'height': 720}, color_scheme='dark')
        page.set_default_timeout(5500)
        for path in ['/', '/login', '/register', '/research']:
            page.goto(root + path)
            bar = page.locator('.siteBar')
            bar.wait_for()
            assert bar.bounding_box()['height'] < 80
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
            assert not page.get_by_text('Career guide', exact=False).count()
            page.evaluate('window.scrollTo(0, document.body.scrollHeight)')
            page.wait_for_timeout(300)
            assert abs(bar.bounding_box()['y']) < 1
            page.get_by_label('Pause slides').click()
            caption = page.locator('.caption strong')
            paused = caption.inner_text()
            page.wait_for_timeout(1650)
            assert caption.inner_text() == paused
            page.get_by_label('Play slides').click()
            page.wait_for_timeout(1700)
            assert caption.inner_text() != paused
            page.get_by_label('Next slide').click()
            page.get_by_label('Play slides').focus()
            page.keyboard.press('Space')
            page.get_by_label('Pause slides').wait_for()
            print('PASS', width, path)
        page.close()
    browser.close()
