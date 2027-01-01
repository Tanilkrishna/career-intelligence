"""Exercise real React routes with isolated browser storage and simulated API responses."""
import os
from playwright.sync_api import sync_playwright

root = os.getenv('UI_URL', 'http://localhost:3000')
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    page = browser.new_page()
    page.set_default_timeout(6000)
    page.route('**/api/v1/**', lambda r: r.fulfill(json={}))
    page.route('**/auth/social', lambda r: r.fulfill(json=[]))
    page.goto(root + '/unknown-link')
    page.get_by_role('heading', name='Page not found').wait_for()
    page.get_by_role('link', name='Find jobs').click()
    page.wait_for_url(root + '/jobs')
    print('PASS unknown link recovery')
    for start, role, target, expected in [
        ('/dashboard/settings', 'candidate', 'Engineer', '/dashboard/settings'),
        ('/dashboard/readiness', 'candidate', '', '/onboarding?next=%2Fdashboard%2Freadiness'),
        ('/recruiter', 'candidate', 'Engineer', '/access'),
        ('/recruiter', 'recruiter', '', '/recruiter'),
        ('/dashboard/settings', 'admin', '', '/admin'),
        ('/login?next=https%3A%2F%2Fexample.org', 'candidate', '', '/onboarding'),
    ]:
        page.evaluate('localStorage.clear()')
        user = dict(accessRole=role, targetRole=target, email='test@example.org')
        page.route('**/auth/login', lambda r: r.fulfill(json=dict(data=dict(user=user, accessToken='test'))))
        page.goto(root + start)
        page.locator('input[name=email]').wait_for()
        if start == '/dashboard/settings':
            page.get_by_text('Register here', exact=True).click()
            page.get_by_text('Sign in here', exact=True).click()
        page.locator('input[name=email]').fill(user['email'])
        page.locator('input[name=password]').fill('test-password')
        page.locator('button[type=submit]').click()
        page.wait_for_url(root + expected)
        print('PASS', role, start, expected)
    page.evaluate('localStorage.clear()')
    page.route('**/auth/social', lambda r: r.fulfill(json=['google']))
    page.route('**/auth/social/google/start*', lambda r: r.fulfill(
        status=302, headers={'Location': root + '/login?social=pending'}))
    page.route('**/auth/social/pending', lambda r: r.fulfill(json=dict(mode='login', email='test@example.org')))
    page.route('**/auth/social/finish', lambda r: r.fulfill(json=dict(data=dict(
        user=dict(accessRole='candidate', targetRole='Engineer'), accessToken='fixture'))))
    page.goto(root + '/dashboard/settings')
    page.get_by_role('button', name='Google').click()
    page.get_by_text('test@example.org', exact=True).wait_for()
    page.locator('button[type=submit]').click()
    page.wait_for_url(root + '/dashboard/settings')
    print('PASS simulated OAuth return')
    browser.close()
