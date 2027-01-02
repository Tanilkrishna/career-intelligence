"""Isolated browser checks. All account and listing API traffic uses synthetic records."""
import os
from playwright.sync_api import sync_playwright, expect

root = os.getenv('UI_URL','http://localhost:3000')
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    for width in [360,1366]:
        items = []
        errors = []
        page = browser.new_page(viewport={'width':width,'height':850}, reduced_motion='reduce')
        page.set_default_timeout(10000)
        page.on('pageerror', lambda error: errors.append(str(error)))
        def api(route):
            req = route.request
            data = {}
            if req.url.endswith('/listings'):
                data = dict(jobs=[dict(title='Designer',company='Example',source='Lever',url='https://example.org/1')],sources=[])
            elif '/me/tracker' in req.url:
                if req.method=='POST':
                    items.append(dict(**req.post_data_json,id='1',stage='Saved',followUp=''))
                elif req.method=='PATCH':
                    items[0].update(req.post_data_json)
                elif req.method=='DELETE':
                    items.clear()
                data = items
            elif req.url.endswith('/workspace'):
                jobs = [dict(_id=i,title=i,skills=[]) for i in ['Designer','Engineer']]
                reviews = [dict(_id='a',job='Engineer',email='test@example.org',status='invited',expires='2031-02-03')]
                data = dict(jobs=jobs,reviews=reviews,org='Example')
            route.fulfill(json=data)
        page.route('**/api/v1/**',api)
        page.goto(root + '/')
        def identity(role):
            page.evaluate("""role => {localStorage.setItem('token','fixture'); localStorage.setItem('user',
              JSON.stringify({id:'fixture',accessRole:role,targetRole:'Engineer',email:'demo@example.org'}))}""",role)
        if width == 360:
            toggle = page.get_by_role('button', name='Navigation')
            toggle.click()
            expect(page.locator('#public-nav')).to_be_visible()
            page.keyboard.press('Escape')
            expect(toggle).to_be_focused()
            expect(page.locator('#public-nav')).to_be_hidden()
            toggle.click()
            page.get_by_text('Sample report', exact=True).click()
            expect(page.locator('#public-nav')).to_be_hidden()
            assert page.url.endswith('#example')
        identity('candidate')
        page.goto(root + '/jobs')
        page.get_by_text('Save job',exact=True).click()
        page.get_by_text('Saved ✓',exact=True).click()
        stage = page.locator('.trackJob select')
        search = page.get_by_label('Search applications')
        search.fill('unmatched')
        expect(page.get_by_text('No matching applications')).to_be_visible()
        search.fill('EXAMPLE')
        expect(stage).to_be_visible()
        page.get_by_role('button', name='Board', exact=True).click()
        expect(page.locator('.jobBoard .jobColumn')).to_have_count(5)
        stage.select_option('Interview')
        expect(page.locator('.jobBoard .jobColumn').nth(2).locator('article')).to_have_count(1)
        page.get_by_role('button', name='List', exact=True).click()
        page.get_by_role('button', name='Find workspace page').click()
        page.get_by_label('Filter pages').fill('readiness')
        expect(page.locator('dialog a')).to_have_count(1)
        page.keyboard.press('Escape')
        expect(page.locator('dialog')).to_be_hidden()
        expect(stage).to_have_value('Interview')
        page.locator('input[type=date]').fill('2025-01-01')
        expect(page.get_by_text('Follow-up due',exact=True)).to_be_visible()
        page.reload()
        expect(stage).to_have_value('Interview')
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        page.on('dialog',lambda dialog:dialog.accept())
        page.get_by_role('button',name='Remove Designer').click()
        expect(page.get_by_text('Save your first job')).to_be_visible()
        identity('recruiter')
        page.goto(root + '/recruiter')
        page.locator('.workStats button').filter(has_text='Invited').click()
        page.get_by_label('Search review queue').fill('unknown')
        expect(page.get_by_text('No matching reviews')).to_be_visible()
        page.get_by_text('Clear search').click()
        page.get_by_text('View application').click()
        expect(page.get_by_label('Current position')).to_have_value('Engineer')
        expect(page.get_by_label('Find an applicant')).to_have_value('test@example.org')
        page.get_by_text('+ Create a position').click()
        expect(page.get_by_label('Position title')).to_be_focused()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        assert not errors, errors
        print('PASS',width)
        page.close()
    browser.close()
