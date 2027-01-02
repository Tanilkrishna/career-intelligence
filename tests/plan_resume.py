"""Exercise posting-only plan persistence against the local app."""
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    page = browser.new_page(viewport={'width':390, 'height':860})
    page.set_default_timeout(15000)
    page.goto(os.getenv('UI_URL', 'http://localhost:3000') + '/research')
    for start in ['Use example', 'Load saved posting']:
        for label in [start, 'Read posting', 'Posting only']:
            page.get_by_text(label, exact=True).first.click()
        page.locator('.chapters button').last.click()
        day = page.locator('.week input').first
        day.wait_for()
        if start == 'Use example':
            assert not day.is_checked()
            day.check()
            page.reload()
        else:
            assert day.is_checked()
    browser.close()
    print('PASS posting-only plan resume')
