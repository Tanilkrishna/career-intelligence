"""Run against a disposable seeded database and local Vite server only."""
from playwright.sync_api import sync_playwright
from uuid import uuid4

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    for width in (390, 1366):
        page = browser.new_page(viewport={'width':width,'height':850})
        page.set_default_timeout(45000)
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

            page.goto(root+'/dashboard/readiness')
            check('Frontend Developer readiness')
            page.get_by_label('Years of experience').fill('0.5')
            click('Save plan')
            check('30/100')
            milestone = page.get_by_text('Set up development environment and tooling',exact=True)
            milestone.click()
            page.get_by_text('Roadmap · 0% complete', exact=True).wait_for(state='hidden')
            click('Assess React')
            check('Submit assessment')
            for group in page.locator('fieldset').all():
                group.locator('input').first.check()
            click('Submit assessment')
            check('Frontend Developer readiness')
            assert 'correct ·' in page.locator('body').inner_text()
            page.reload()
            check('Frontend Developer readiness')
            assert milestone.locator('input').is_checked()
            click('Review résumé')
            page.locator('textarea[name=resume]').fill('Skills: React and TypeScript. Developed accessible components and improved keyboard navigation in a dashboard. Tested a real user journey.')
            click('Review resume')
            check('ATS readability')
            page.goto(root+'/dashboard/readiness')
            check('Frontend Developer readiness')
            assert 'provisional' not in page.locator('body').inner_text()
            assert milestone.locator('input').is_checked()
            assert not errors, errors
            print('PASS',width)
        except Exception:
            print(page.url,page.locator('body').inner_text()[:700],errors)
            raise
        finally:
            page.close()
    browser.close()
