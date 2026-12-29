"""Run with Vite and the API on a disposable localhost hiring_ui database."""
from pathlib import Path
from uuid import uuid4
import subprocess
from playwright.sync_api import sync_playwright

backend = Path(__file__).resolve().parents[1] / 'backend'
prefix = uuid4().hex[:8]
emails = [prefix + name + '@example.org' for name in ('admin', 'recruiter', 'candidate')]
password = uuid4().hex
# Only modify test accounts in the explicitly selected local fixture database.
fixture = """
const m = require('mongoose');
const User = require('./src/modules/users/user.model');
const Skill = require('./src/modules/skills/skill.model');
const Record = require('./src/modules/skills/userSkill.model');
(async () => {
  await m.connect('mongodb://127.0.0.1:31989/hiring_ui');
  const [admin, student] = await Promise.all(process.argv.slice(1).map(email=>User.findOne({email})));
  if (!student || !admin) throw Error('Start API with the hiring_ui fixture database');
  await User.updateOne({_id:admin.id},{$set:{accessRole:'admin'},$inc:{sessionVersion:1}});
  const skill = await Skill.findOne({name:'React'});
  await Record.create({userId:student.id,skillId:skill.id,evidence:[{source:'code_patterns',rawScore:70,
    metadata:{bindingChecked:true,locations:[{file:'App.jsx',line:12,pattern:'useState',
      url:'https://github.com/sample/example/blob/HEAD/App.jsx#L12'}]}}]});
})().finally(()=>m.disconnect());
"""
root = 'http://localhost:5173'
with sync_playwright() as pw:
    api = pw.request.new_context()
    for email in emails:
        response = api.post('http://localhost:5000/api/v1/auth/register', data={'email':email,'password':password})
        assert response.ok, response.status
    subprocess.run(['node','-e',fixture,emails[0],emails[2]],cwd=backend,check=True)
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    errors = []
    def login(i):
        page = browser.new_page(viewport={'width':1366 if i == 0 else 390,'height':850})
        page.set_default_timeout(60000)
        page.on('pageerror', lambda err: errors.append(str(err)))
        page.on('dialog', lambda dialog: dialog.accept())
        page.goto(root+'/login')
        page.locator('input[type=email]').fill(emails[i])
        page.locator('input[type=password]').fill(password)
        page.locator('button[type=submit]').click()
        page.wait_for_url(lambda url: '/login' not in url)
        return page
    def check(page,label):
        page.get_by_text(label,exact=True).first.wait_for()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),label
    def click(page,label):
        page.get_by_text(label,exact=True).first.click()
    hr = login(1)
    click(hr,'Recruiter access and invitations')
    hr.get_by_label('Company name').fill('Acme')
    hr.get_by_label('Company website').fill('https://example.org')
    hr.get_by_label('Professional affiliation').fill('Company directory')
    click(hr,'Submit for verification')
    check(hr,'pending')
    admin = login(0)
    card = admin.locator('article').filter(has_text=emails[1])
    card.get_by_label('Verified organization ID').fill(prefix+'.example.org')
    card.get_by_role('checkbox').check()
    card.get_by_text('Approve',exact=True).click()
    card.get_by_text('approved', exact=True).wait_for()
    hr.wait_for_url('**/login?access=changed')
    print('PASS session invalidated')
    hr.close()
    hr = login(1)
    check(hr,'Recruiter workspace')
    hr.get_by_label('Position title').fill('Web developer')
    hr.get_by_label('Job description').fill('Required skills: React, TypeScript and Node.js')
    click(hr,'Create position')
    hr.get_by_label('Candidate account email').fill(emails[2])
    click(hr,'Send in-app invitation')
    check(hr,'invited')
    student = login(2)
    click(student,'Recruiter access and invitations')
    click(student,'Share sample/example')
    check(student,'shared')
    hr.reload()
    hr.get_by_label('Consent',exact=True).select_option('invited')
    check(hr,'No matching applicants.')
    hr.get_by_label('Consent',exact=True).select_option('all')
    click(hr,'Open interview guide')
    check(hr,'Save private report')
    assert hr.locator('.prompt').count() == 1
    hr.get_by_label('Private notes').first.fill('Private observation')
    click(hr,'Next question →')
    assert hr.get_by_label('Private notes').input_value() == ''
    hr.get_by_label('Observation',exact=True).select_option('Partial')
    click(hr,'Follow-up question')
    click(hr,'Previous')
    assert hr.get_by_label('Private notes').input_value() == 'Private observation'
    click(hr,'Notes')
    check(hr,'Private observation')
    click(hr,'Interview')
    click(hr,'Save private report')
    check(hr,'Private report saved.')
    hr.reload()
    click(hr,'Open interview guide')
    assert hr.get_by_label('Private notes').first.input_value() == 'Private observation'
    click(student,'Withdraw sharing')
    check(student,'withdrawn')
    check(hr,'withdrawn')
    assert not errors, errors
    print('PASS recruiter, admin and candidate workflow')
    browser.close()
