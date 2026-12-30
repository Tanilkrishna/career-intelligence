"""Run with a local disposable database. Covers candidate choice and permission isolation."""
from playwright.sync_api import sync_playwright
from uuid import uuid4

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    page = browser.new_page(viewport={'width':360,'height':830}, reduced_motion='reduce')
    page.set_default_timeout(90000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    root='http://localhost:5173'
    def click(label):
        page.get_by_text(label,exact=True).first.click()
    def check(label):
        page.get_by_text(label,exact=True).first.wait_for()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),label
    email = uuid4().hex+'@example.org'
    password = uuid4().hex
    def sign(path):
        page.goto(root+path)
        page.locator('input[type=email]').fill(email)
        if path == '/register':
            page.locator('[name=fullName]').fill('Alex Lane')
            page.locator('[name=stage]').select_option('Student')
        page.locator('input[type=password]').fill(password)
        page.locator('button[type=submit]').click()
    sign('/register')
    check('What brings you here?')
    page.get_by_label('Your main goal').select_option('hire')
    check('Request recruiter access')
    assert page.evaluate('JSON.parse(localStorage.user).accessRole') == 'candidate'
    page.goto(root+'/onboarding')
    page.get_by_label('Your main goal').select_option('apply')
    for label in ('Frontend Engineer','Continue to Stack','Frontend (React)','Continue to Experience','Beginner','Final Step','30 min/day','Start Your Journey'):
        click(label)
    check('Check a posting against your work')
    page.get_by_role('button', name='Open navigation').click()
    page.keyboard.press('Escape')
    page.wait_for_function("document.activeElement.id==='menu-toggle'")
    page.get_by_role('button', name='Open navigation').click()
    click('Logout')
    page.wait_for_url('**/login*')
    sign('/login')
    check('Check a posting against your work')
    click('Compare a job posting')
    check('Use example')
    assert not errors,errors
    print('PASS candidate onboarding, server persistence, keyboard navigation and job match')
    browser.close()
