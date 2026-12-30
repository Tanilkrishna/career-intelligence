"""Live public lookup and local-model test. Use a disposable seeded database."""
from uuid import uuid4
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    for width in [390, 1366]:
        page = browser.new_page(viewport={'width':width, 'height':900})
        page.set_default_timeout(55000)
        errors = []
        page.on('pageerror', lambda err: errors.append(str(err)))
        def click(label):
            page.get_by_text(label, exact=True).first.click()
        def check(label):
            page.get_by_text(label, exact=True).first.wait_for()
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), label
        try:
            page.goto('http://localhost:5173/')
            click('Research a company')
            click('Use example')
            click('Read posting')
            check('Confirm the employer')
            assert page.get_by_label('Company name').input_value() == 'Microsoft'
            click('Find company')
            page.locator('select').select_option(label='Microsoft')
            click('Research company')
            click('React')
            page.locator('.chapters button').nth(1).click()
            check('Company record')
            check('Public projects and technology')
            click('Public projects and technology')
            assert page.locator('a[href*="github.com/microsoft/"]').count()
            click('Annual financial record')
            assert page.locator('a[href*="sec.gov/Archives/"]').count()
            page.locator('.chapters button').nth(3).click()
            check('Seven-day preparation plan')
            page.locator('.week input').first.check()
            page.locator('.chapters button').nth(2).click()
            click('Next question →')
            assert 'Local MiniLM' in page.locator('body').inner_text()
            page.locator('.chapters button').first.click()
            click('Create account to compare')
            page.locator('input[type=email]').fill(uuid4().hex+'@example.org')
            page.locator('[name=fullName]').fill('Alex Lane')
            page.locator('[name=stage]').select_option('Student')
            page.locator('input[type=password]').fill('Aa!'+uuid4().hex)
            page.locator('button[type=submit]').click()
            for label in ['Frontend Engineer','Continue to Stack','Frontend (React)','Continue to Experience','Beginner','Final Step','30 min/day','Start Your Journey']:
                click(label)
            check('Compare a job posting')
            assert 'TypeScript' in page.locator('#posting').input_value()
            assert not page.evaluate("sessionStorage.getItem('companyJob')")
            click('Compare skills')
            check('Evidence coverage')
            check('Interview practice')
            if width == 1366:
                click('Review resume')
                page.locator('textarea[name=resume]').fill('Built React components with TypeScript and REST APIs for a dashboard. Tested keyboard navigation and reduced rendering time by 20%.')
                click('Review resume')
                check('ATS readability')
                quiz = page.locator('details').filter(has_text='React').first
                quiz.locator('summary').click()
                for n, answer in enumerate([1, 0, 2]):
                    quiz.locator(f'input[name="{n}"][value="{answer}"]').check()
                quiz.get_by_role('button', name='Check answers').click()
                check('Try again')
                click('Job match')
                assert 'TypeScript' in page.locator('#posting').input_value()
                click('Scan GitHub')
                page.get_by_placeholder('GitHub Username').fill('Tanilkrishna/career-intelligence')
                click('Run Evaluation')
                page.get_by_label('Close evaluation').click(timeout=120000)
                click('Compare a job posting')
                assert 'TypeScript' in page.locator('#posting').input_value()
                click('Compare skills')
                check('Evidence coverage')
                content = page.locator('body').inner_text()
                assert 'Resume · Mentioned' in content and 'Quiz · 100%' in content, content[:1000]
            click('Research a company')
            page.locator('#description').fill('Company: Acme\nRole: Backend Developer\nRequired: Node.js, SQL')
            click('Read posting')
            click('Posting only')
            check('Role requirements')
            click('Compare my evidence')
            check('Compare a job posting')
            assert 'Acme' in page.locator('#posting').input_value()
            assert not errors, errors
            print('PASS', width)
        except Exception:
            print(page.url,page.locator('body').inner_text()[:600],errors)
            raise
        finally:
            page.close()
    browser.close()
