"""Visual behavior and accessibility against local Vite. No live accounts or external calls."""
from pathlib import Path
from playwright.sync_api import sync_playwright

axe = Path(__file__).resolve().parents[1] / 'frontend/node_modules/axe-core/axe.min.js'
root = 'http://localhost:5173'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    page = browser.new_page(reduced_motion='reduce', color_scheme='light')
    page.set_default_timeout(90000)
    errors = []
    page.on('pageerror', lambda err: errors.append(str(err)))

    def check(label):
        page.get_by_text(label,exact=True).first.wait_for()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), (label,page.viewport_size)

    def audit(label):
        page.add_script_tag(path=str(axe))
        issues = page.evaluate("""async () => (await axe.run(document, {runOnly: {
          type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})).violations.map(v=>
            [v.id,v.nodes.slice(0,4).map(n=>[n.target,n.failureSummary])])""")
        assert not issues, (label, issues)
        print('PASS',label)

    for width in [360,1366]:
        page.set_viewport_size({'width':width,'height':850})
        page.goto(root)
        check('Research a company')
        page.get_by_role('button', name='Testing').click()
        check('Testing evidence')
        await_theme = page.get_by_role('button', name='Theme:')
        if width == 360:
            await_theme.click()
            await_theme.click()
        assert page.locator('html').get_attribute('data-theme') == 'dark'
        audit('student preview dark '+str(width))
        page.get_by_text('Recruiters',exact=True).click()
        check('Request recruiter access')
        page.get_by_role('button', name='Node.js').click()
        check('Node.js evidence')
        assert 'Résumé only' not in page.locator('body').inner_text()
        page.get_by_text('Request recruiter access',exact=True).click()
        check('Create Account')
        assert 'intent=hiring' in page.url
        page.get_by_text('Sign in here').click()
        check('Sign In')
        assert 'intent=hiring' in page.url
    await_theme.click()
    page.goto(root)
    check('Research a company')
    assert page.locator('html').get_attribute('data-theme') == 'light'
    page.get_by_text('Recruiters',exact=True).click()
    audit('recruiter preview light')

    def fixture(route):
        if route.request.url.endswith('/workspace'):
            job = dict(_id='demo',title='Frontend',description='Frontend role',skills=[dict(name='React',priority='Required')])
            reports = [dict(_id=str(i),email='sample'+str(i)+'@example.org',job='demo',status='shared',
                            expires='2030-01-01',guide=dict(rows=[dict(name='React', found=i==1)])) for i in range(2)]
            route.fulfill(json=dict(jobs=[job],reviews=reports,org='sample'))
        else:
            route.fulfill(json={})
    page.route('**/hiring/**', fixture)
    page.evaluate("""() => {localStorage.setItem('token','fixture');localStorage.setItem('user',JSON.stringify({accessRole:'recruiter',email:'hr@example.org'}))}""")
    page.goto(root+'/recruiter')
    check('Evidence from opened reports')
    assert page.locator('tbody tr').count()==2
    page.get_by_label('Find an applicant').fill('sample1')
    assert page.locator('article').count()==1
    page.get_by_label('Find an applicant').fill('')
    page.set_viewport_size({'width':360,'height':850})
    check('Evidence from opened reports')
    audit('mobile recruiter workspace')
    assert not errors,errors
    browser.close()
