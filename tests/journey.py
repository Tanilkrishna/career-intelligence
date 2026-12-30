"""Run against a disposable seeded database and local Vite server only."""
from playwright.sync_api import sync_playwright
from uuid import uuid4

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    for width in (390, 1366):
        page = browser.new_page(viewport={'width':width,'height':850})
        page.set_default_timeout(18000)
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        root='http://localhost:5173'
        def click(label):
            page.get_by_text(label, exact=True).first.click()
        def check(label):
            page.get_by_text(label,exact=True).first.wait_for()
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), (label,width)
        try:
            page.goto(root+'/register')
            page.locator('input[type=email]').fill(uuid4().hex+'@example.org')
            page.locator('[name=fullName]').fill('Alex Lane')
            page.locator('[name=stage]').select_option('Student')
            page.locator('input[type=password]').fill('Aa!'+uuid4().hex)
            page.locator('button[type=submit]').click()
            for label in ('Frontend Engineer','Continue to Stack','Frontend (React)','Continue to Experience','Beginner','Final Step','30 min/day','Start Your Journey'):
                click(label)
            check('Compare a job posting')
            page.get_by_text('React', exact=True).first.wait_for()
            click('Compare a job posting')
            click('Use example')
            click('Compare skills')
            check('Evidence coverage')
            page.goto(root+'/dashboard/assessments')
            page.locator('textarea[name=resume]').fill('Built React components with TypeScript and tested application behavior. Improved rendering performance by measuring updates.')
            click('Review resume')
            check('ATS readability')
            page.goto(root+'/dashboard/settings')
            check('Delete assessment results')
            page.on('dialog',lambda dialog: dialog.accept())
            click('Delete assessment results')
            check('Assessment results deleted.')
            click('Delete scan history')
            check('Scan history deleted.')
            assert not errors, errors
            print('PASS', width)
        except Exception:
            print(page.url,page.locator('body').inner_text()[:540], errors)
            raise
        finally:
            page.close()
    browser.close()
