"""Read-only browser checks against the local preview with synthetic auth responses."""
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    for width in [360, 1366]:
        page = browser.new_page(viewport={'width': width, 'height': 800}, reduced_motion='reduce')
        root = 'http://localhost:3000'
        page.route('**/api/v1/**', lambda route: route.fulfill(status=410, json={}))
        page.route('**/auth/social', lambda route: route.fulfill(json=['google','linkedin','github']))
        page.goto(root + '/register?social=pending&intent=hiring')
        expect(page.get_by_role('alert')).to_contain_text('Session expired')
        expect(page.locator('form')).to_have_count(0)
        page.get_by_role('link', name='Start again').click()
        expect(page.get_by_role('alert')).to_have_count(0)
        expect(page.locator('select')).to_have_value('Recruiter')
        expect(page.locator('.providers button')).to_have_count(3)
        expect(page.locator('button[type=submit]')).to_be_in_viewport()
        page.route('**/auth/social', lambda route: route.abort(), times=1)
        page.goto(root + '/login')
        expect(page.locator('input[name=email]')).to_be_visible()
        page.get_by_role('button', name='Retry').click()
        expect(page.locator('.providers button')).to_have_count(3)
        page.goto(root + '/login?social=cancelled')
        expect(page.get_by_role('alert')).to_contain_text('cancelled')
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        print('PASS recovery', width)
        page.close()
    browser.close()
