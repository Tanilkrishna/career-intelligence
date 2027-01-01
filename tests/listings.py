"""Local job search UI regression. Requires Playwright, Chromium and openpyxl."""
from io import BytesIO
from pathlib import Path
import os
from openpyxl import load_workbook
from playwright.sync_api import sync_playwright

root = os.getenv('UI_URL','http://localhost:5173')
template = Path(__file__).resolve().parents[1]/'frontend/public/jobs-template.xlsx'
wb = load_workbook(template)
sheet = wb.active
sheet.append(['Data Intern','Sample','Open listing','Delhi','','SQL and dashboards'])
sheet['C2'].hyperlink='https://unstop.com/jobs/example'
sheet.append(['Data Intern','Sample','https://unstop.com/jobs/example?utm_source=test'])
sheet.append(['Invalid','Sample','javascript:alert(1)'])
file=BytesIO()
wb.save(file)
jobs=[dict(source='Lever',company='Example',title='Backend Engineer '+str(i),location='Remote',url='https://jobs.lever.co/example/'+str(i)) for i in range(14)]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for width in [1366,360]:
        page=browser.new_page(viewport={'width':width,'height':850},color_scheme='dark' if width==1366 else 'light')
        page.set_default_timeout(5500)
        errors=[]
        page.on('pageerror',lambda e: errors.append(str(e)))
        def fetch(route):
            route.fulfill(json=dict(jobs=jobs,sources=[dict(company='Example',source='Lever',count=14,available=True,checked='2026-01-01T12:00:00Z')]))
        page.route('**/intelligence/listings',fetch)
        def click(label):page.get_by_text(label,exact=True).first.click()
        def check(label):
            page.get_by_text(label,exact=True).first.wait_for()
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),label
        page.goto(root+'/jobs')
        check('14 results')
        click('Next')
        check('Backend Engineer 12')
        click('Research')
        page.locator('#description').wait_for()
        page.go_back()
        check('Backend Engineer 12')
        page.get_by_label('Keywords').fill('engineer 13')
        check('1 result')
        click('Reset filters')
        click('Import jobs')
        def upload(name,content):
            page.locator('input[type=file]').set_input_files(dict(name=name,mimeType='application/octet-stream',buffer=content))
        upload('jobs.xlsx',file.getvalue())
        check('2 valid · 1 skipped')
        click('Import valid jobs')
        check('1 added · 1 duplicate links skipped')
        assert page.get_by_text('Original listing').get_attribute('href')=='https://unstop.com/jobs/example'
        page.reload()
        click('Import jobs')
        upload('teal.csv',b'Job Title,Company Name,Job URL,Location,Source\nDesigner,Example,https://example.com/designer,"Paris, France",Teal')
        check('1 valid · 0 skipped')
        click('Import valid jobs')
        check('Imported (2)')
        page.get_by_label('Source',exact=True).select_option('Teal')
        check('Designer')
        page.get_by_label('Remove Designer').click()
        check('Imported (1)')
        page.get_by_label('Keywords').fill('sql')
        check('Data Intern')
        click('Research')
        assert 'SQL and dashboards' in page.locator('#description').input_value()
        page.go_back()
        check('Data Intern')
        assert page.get_by_label('Keywords').input_value() == 'sql'
        page.unroute('**/intelligence/listings')
        page.route('**/intelligence/listings',lambda route:route.abort())
        page.goto(root+'/jobs')
        check('Retry')
        check('Data Intern')
        assert not errors,errors
        page.close()
        print('PASS',width)
