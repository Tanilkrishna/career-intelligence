"""Synthetic browser journeys. All database calls are intercepted."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
from interface import ROOT, DEST, EXPIRY, fixture


def respond(route):
    if '/hiring/review/' not in route.request.url:
        return fixture(route)
    topics = ['State', 'Reliability', 'Accessibility', 'Testing', 'Performance', 'Design', 'Trade-offs']
    source = dict(url='https://example.org/project', file='Calendar.jsx', skill='React', pattern='useState')
    questions = [dict(topic=topic, source=source,
                      question='How did you decide which state belongs in the calendar component?',
                      rubric='A concrete decision about ownership and updates.',
                      follow='What changes when a second view needs the same state?',
                      probe='Which component updates first?') for topic in topics]
    route.fulfill(json=dict(_id='0', email='alex@example.org', expires=EXPIRY, notes=[],
                            project=dict(repo='alex/calendar', sources=[source]),
                            job=dict(title='Frontend Engineer',_id='0', description='Build a calendar.'),
                            guide=dict(method='Project references', questions=questions,
                                       rows=[dict(name='React',found=True)])))


def capture(name):
    page.evaluate('document.fonts.ready')
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), name
    if DEST:
        page.screenshot(path=str(Path(DEST)/(name+'-'+str(width)+'.jpg')), quality=86,animations='disabled')


def click(text):
    page.get_by_text(text,exact=True).first.click()


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for width in [1440,375]:
        page = browser.new_page(viewport=dict(width=width,height=960),reduced_motion='reduce')
        page.set_default_timeout(15000)
        errors=[]
        page.on('pageerror',lambda error:errors.append(str(error)))
        page.route('**/api/v1/**',respond)
        page.goto(ROOT)
        page.evaluate("""localStorage.setItem('token','fixture'); localStorage.setItem('user',
          JSON.stringify({accessRole:'candidate',email:'maya@example.org',id:'demo'}))""")
        page.goto(ROOT+'/onboarding')
        page.get_by_label('Your main goal').select_option('apply')
        for n,(selection,action) in enumerate([('Frontend Engineer','Continue to Stack'),
                                 ('Frontend (React)','Continue to Experience'),
                                 ('Beginner','Final Step'),('30 min/day','Start Your Journey')]):
            click(selection)
            if n:
                capture('candidate-setup-'+str(n+1))
            click(action)
        page.get_by_text('Check a posting against your work').wait_for()
        click('Follow-ups')
        page.locator('.agenda time').first.wait_for()
        if width>1000:
            page.get_by_label('Collapse sidebar').click()
            page.get_by_label('Expand sidebar').click()
        page.goto(ROOT+'/dashboard/assessments')
        click('Quizzes')
        expect(page.get_by_label('Resume text')).to_be_hidden()
        click('Résumé')
        expect(page.get_by_label('Resume text')).to_be_visible()
        page.goto(ROOT+'/dashboard/tracker')
        click('Board')
        page.locator('.jobBoard article').first.wait_for()
        capture('candidate-board')
        page.goto(ROOT+'/dashboard/recommendations')
        page.get_by_label('Filter practice projects').fill('team')
        expect(page.locator('.projectGrid h2')).to_have_count(1)
        page.goto(ROOT+'/dashboard/gaps')
        click('Use example')
        assert page.locator('#posting').input_value()
        print('PASS candidate journeys',width)
        page.evaluate("""localStorage.setItem('user',JSON.stringify({
           accessRole:'recruiter',email:'hr@example.org',id:'demo'}))""")
        page.goto(ROOT+'/recruiter')
        click('Review project')
        page.locator('.prompt').wait_for()
        capture('recruiter-interview')
        click('Next question →')
        page.get_by_label('Observation').select_option('Partial')
        page.get_by_label('Private notes').fill('Discuss how updates propagate.')
        click('Notes')
        page.get_by_text('Discuss how updates propagate.').wait_for()
        capture('recruiter-notes')
        click('Projects')
        page.get_by_text('alex/calendar',exact=True).wait_for()
        click('Overview')
        page.get_by_text('Evidence against the position').wait_for()
        assert not errors, errors
        print('PASS interview journey',width)
        page.close()
    browser.close()
