"""Exercise every UI route using a disposable browser and synthetic API data.

Run from the repository root against the local build. Optional UI_ARTIFACTS
captures screenshots. Set UI_ROUTES to a comma-separated subset for a recheck.
"""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = 'http://localhost:3000'
DEST = os.getenv('UI_ARTIFACTS')
SUBSET = os.getenv('UI_ROUTES', '').split(',')
AXE = Path('frontend/node_modules/axe-core/axe.min.js')
ROUTES = {
    'guest': ['/', '/recruiters', '/login', '/register', '/jobs', '/research',
              '/terms', '/privacy', '/unknown-link'],
    'candidate': ['/onboarding', '/dashboard', '/dashboard/tracker',
                  '/dashboard/assessments', '/dashboard/readiness', '/dashboard/gaps',
                  '/dashboard/recommendations', '/dashboard/settings', '/access',
                  '/career/maya', '/jobs', '/research'],
    'recruiter': ['/recruiter'],
    'admin': ['/admin'],
}
COMPANIES = ['Orbit', 'Studio Labs', 'Coast', 'Nova']
ROLES = ['Frontend Engineer', 'Product Designer', 'Backend Engineer']
EMAILS = ['alex', 'meera', 'james', 'leo', 'hana', 'sara']
EXPIRY = '2030-01-01T00:00:00Z'


def fixture(route):
    url = route.request.url.split('?')[0]
    data = {}
    if url.endswith('/social'):
        data = ['google', 'linkedin', 'github']
    if url.endswith('/career/state'):
        data = dict(data=dict(gaps=[]))
    if url.endswith('/listings'):
        data = dict(sources=[dict(available=True, source='Lever', count=4, company='Orbit',
                                  checked='2026-12-01T12:00:00Z')],
                    jobs=[dict(company=c, title=ROLES[i % 3], source='Lever', location='Remote',
                               url='https://example.org/'+str(i)) for i,c in enumerate(COMPANIES)])
    if url.endswith('/tracker'):
        data = [dict(id=str(i), stage=stage, company=COMPANIES[i], title=ROLES[i % 3],
                     url='https://example.org/'+str(i), followUp='2030-02-01')
                for i,stage in enumerate(['Saved','Applied','Interview','Applied'])]
    if url.endswith('/candidate'):
        data = dict(projects=[], invites=[dict(_id='1', status='invited', expires=EXPIRY,
                    recruiter=dict(email='hr@example.org'),
                    job=dict(title=ROLES[0], org='Studio Labs', description='Build accessible web apps.'))])
    if url.endswith('/assessments'):
        data = dict(quizzes=[])
    if url.endswith('/roles'):
        data = [dict(_id='dev', roleName=ROLES[0])]
    if url.endswith('/gap-analysis/dev'):
        data = dict(gaps=[],metCount=2,totalRequired=2)
    if url.endswith('/career/profile'):
        tasks = ['HTML','CSS','Build a reusable React component','Add keyboard navigation','Test your component']
        data = dict(targetRoleId='dev', targetRoleName=ROLES[0], readinessScore=70,
                    readinessBreakdown=dict(skillCoverage=70,projectRelevance=65,experienceWeight=75,resumeQuality=80),
                    estimatedTotalWeeks=3, completionPercentage=40, roadmap=[dict(name='Core',status='active',
                    milestones=[dict(title=t,completed=i<2) for i,t in enumerate(tasks)],projects=[])])
    if url.endswith('/recommendations'):
        data = dict(data=[dict(difficulty=level,title=title,matchedSkills=['React'],
                    description='Build a responsive web app with keyboard navigation and error handling.',
                    whyRecommended='Practice state management and accessible components.')
                    for level,title in zip(['Beginner','Intermediate'],['Team calendar','Event explorer'])])
    if url.endswith('/profile/maya'):
        data = dict(data=dict(user=dict(username='Maya',targetRole=ROLES[0],experienceLevel='Intermediate'),
                    topSkills=[dict(skillId=dict(name=s),score=n,level='Intermediate')
                               for s,n in [('React',80),('JavaScript',76),('CSS',68)]],
                    activeProjects=[dict(title='Team calendar',progress=75)],
                    careerScore=dict(readinessPercentage=72,history=[dict(score=62),dict(score=72)])))
    if url.endswith('/workspace'):
        data = dict(org='Studio Labs', jobs=[dict(_id=str(i),title=j,skills=[]) for i,j in enumerate(ROLES)],
                    reviews=[dict(_id=str(i),email=n+'@example.org',status='shared' if i<4 else 'invited',
                                  job=str(i%3),expires=EXPIRY) for i,n in enumerate(EMAILS)])
    if url.endswith('/admin'):
        data = dict(accounts=[dict(_id='1',email='hr@example.org',accessRole='candidate',accessLog=[],
                    application=dict(status='pending',company='Studio Labs',website='https://example.org',
                                     evidence='Company directory'))], events=[])
    route.fulfill(json=data)


def check(page, role, path, width):
    page.goto(ROOT+path)
    page.locator('h1').first.wait_for()
    ready = {'/dashboard':'.agendaItem','/jobs':'.jobResults article','/recruiter':'.queueRow',
             '/admin':'article','/access':'.inviteInbox','/dashboard/tracker':'.trackJob',
             '/dashboard/recommendations':'.projectGrid','/dashboard/readiness':'.measure',
             '/career/maya':'.portfolioGrid','/login':'.providers','/register':'.providers'}
    if path in ready:
        page.locator(ready[path]).first.wait_for()
    assert page.url == ROOT+path, page.url
    assert not page.get_by_text('This view couldn’t load').count()
    page.evaluate('document.fonts.ready')
    if DEST:
        name = role+'-'+(path.strip('/').replace('/','-') or 'home')+'-'+str(width)
        page.screenshot(path=str(Path(DEST)/(name+'.jpg')), quality=86,animations='disabled')
    assert page.evaluate('''[document.documentElement,...document.querySelectorAll("main,.pageCanvas")]
                         .every(el=>el.scrollWidth<=el.clientWidth+1)'''), 'page overflow'
    page.add_script_tag(path=str(AXE))
    issues=page.evaluate('''async()=> (await axe.run(document,{runOnly:{type:"tag",
      values:["wcag2a","wcag2aa","wcag21a","wcag21aa"]}})).violations.map(v=>[v.id,v.nodes[0].target])''')
    assert not issues, issues


if __name__ == '__main__':
    failures=[]
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
        for width in map(int,os.getenv('UI_WIDTHS','1440,375').split(',')):
            page=browser.new_page(viewport=dict(width=width,height=960),reduced_motion='reduce',
                                  color_scheme=os.getenv('UI_SCHEME','light'))
            page.set_default_timeout(10000)
            page.route('**/api/v1/**',fixture)
            page.on('pageerror',lambda error:failures.append(str(error)[:160]))
            page.goto(ROOT)
            for role,paths in ROUTES.items():
                page.evaluate('''role=>{localStorage.clear();sessionStorage.clear();
                  if(role!=="guest"){localStorage.setItem("token","fixture");localStorage.setItem("user",
                  JSON.stringify({id:"fixture",accessRole:role,targetRole:"Frontend Engineer",
                  email:"maya@example.org",careerGoal:"apply",dailyTime:30}))}}''',role)
                for path in paths:
                    if SUBSET[0] and path not in SUBSET:
                        continue
                    try:
                        check(page,role,path,width)
                        print('PASS',width,role,path)
                    except Exception as error:
                        failures.append((width,role,path,str(error)[:160]))
                        print('FAIL',failures[-1])
            page.close()
        browser.close()
    assert not failures, failures
