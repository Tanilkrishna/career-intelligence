import { useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import api from '../services/api/client';

const base = '/readiness';
const card = 'studySurface rounded-2xl border border-slate-700 bg-slate-900 p-5 min-w-0 space-y-4';
const field = 'block mt-2 w-full rounded-lg border border-slate-600 bg-slate-950 px-3 py-2 text-white';
const action = 'rounded-lg bg-teal-300 px-4 py-2 text-sm font-semibold text-slate-950 disabled:opacity-50';
const levels = ['beginner', 'intermediate', 'advanced'];
const labels = { skillCoverage:'Assessed skills', projectRelevance:'Project count', experienceWeight:'Experience', resumeQuality:'Résumé quality' };

function Assignment({ test, submit, busy, cancel }) {
  function finish(e) {
    e.preventDefault();
    const values = new FormData(e.currentTarget);
    submit(test.questions.map(q => ({ questionId:q._id, selectedAnswer:Number(values.get(q._id)) })));
  }
  return <form onSubmit={finish} className={card}>
    <h2 className="font-semibold text-xl">{test.skillName} · {test.level}</h2>
    <p className="text-sm text-slate-300">Choose one answer per question. Your latest result replaces the previous assessment for this skill.</p>
    {test.questions.map((q,i) => <fieldset key={q._id} disabled={busy} className="space-y-2 border-t border-slate-700 py-3">
      <legend className="py-2 font-medium">{i+1}. {q.text}</legend>
      {q.options.map((option,j) => <label key={j} className="flex items-start gap-3 text-sm text-slate-200 cursor-pointer">
        <input type="radio" className="mt-1 shrink-0" name={q._id} value={j} required/>{option}
      </label>)}
    </fieldset>)}
    <button className={action} disabled={busy}>Submit assessment</button>
    <button type="button" className="ml-4 underline" disabled={busy} onClick={cancel}>Cancel</button>
  </form>;
}

export default function Readiness() {
  const { updateRole } = useOutletContext();
  const [data,setData] = useState(null);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const [test,setTest] = useState(null);
  const [result,setResult] = useState('');
  const [selection,setSelection] = useState({});
  async function load(signal) {
    const get = path => api.get(base + path,{signal}).then(r => r.data);
    const [roles,profile] = await Promise.all([get('/gap-analysis/roles'),get('/career/profile')]);
    const analysis = profile.targetRoleId ? await get('/gap-analysis/' + profile.targetRoleId) : null;
    if (!signal?.aborted) setData({roles,profile,analysis});
  }
  useEffect(() => {
    const request = new AbortController();
    load(request.signal).catch(() => { if (!request.signal.aborted) setError('Could not load your plan.'); });
    return () => request.abort();
  }, []);
  async function run(operation) {
    setBusy(true);
    setError('');
    try { await operation(); }
    catch (err) { setError(err.response?.data?.message || 'Unable to save. Please try again.'); }
    finally { setBusy(false); }
  }
  function configure(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const targetRoleId = form.get('role');
    if (data.profile.targetRoleId && data.profile.targetRoleId !== targetRoleId &&
        !window.confirm('Changing your role resets your roadmap and readiness history. Keep your assessment results and continue?')) return;
    run(async () => {
      await api.post(base + '/career/profile', { targetRoleId,
        yearsExperience:Number(form.get('years')), projectCount:Number(form.get('projects')) });
      const user = await api.get('/users/me');
      updateRole(user.data.data.targetRole);
      setResult('');
      await load();
    });
  }
  function begin(gap) {
    run(async () => {
      const claimedLevel = selection[gap.skillId] || gap.claimedLevel || gap.requiredLevel;
      await api.post(base + '/skills/declare', { skillId:gap.skillId, claimedLevel });
      const response = await api.get(base + '/tests/' + gap.skillId);
      if (!response.data.questions.length) throw Error('Empty test');
      setResult('');
      setTest(response.data);
    });
  }
  function submit(answers) {
    run(async () => {
      const {data:r} = await api.post(base + '/tests/submit', {skillId:test.skillId,answers});
      setResult(test.skillName + ' · ' + r.correctCount + '/' + r.totalQuestions + ' correct · ' + r.verifiedLevel);
      setTest(null);
      await load();
    });
  }
  function toggle(phaseIndex,milestoneIndex,completed) {
    run(async () => {
      await api.post(base + '/career/progress', {phaseIndex,milestoneIndex,completed});
      await load();
      setResult(completed ? 'Milestone complete. Your roadmap is up to date.' : 'Milestone reopened.');
    });
  }
  const {roles,profile,analysis} = data || {};
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (data && ['skills','roadmap'].includes(id)) document.getElementById(id)?.scrollIntoView();
  },[Boolean(data)]);
  const snapshots = profile?.readinessSnapshots || [];
  return <div className="space-y-6 text-white [overflow-wrap:anywhere]">
    <header><p className="text-xs uppercase tracking-widest text-teal-300">Career development</p>
      <h1 className="mt-2 text-3xl font-semibold">Readiness and roadmap</h1>
      <p className="mt-2 text-slate-300">Plan for a role and check your knowledge. GitHub scans and three-question practice quizzes stay separate from assessed levels.</p>
    </header>
    {analysis && <nav className="workTabs" aria-label="Readiness sections">
      <a href="#role-plan">Role settings</a><a href="#skills">Skill requirements</a><a href="#roadmap">Milestones</a>
    </nav>}
    {busy && <p role="status">Updating your plan…</p>}
    {error && <p role="alert" className="text-amber-200">{error} {!data && <button className="underline" onClick={()=>window.location.reload()}>Retry</button>}</p>}
    {result && <p role="status" className="celebrate">{result}</p>}
    {test ? <Assignment test={test} submit={submit} cancel={() => setTest(null)} busy={busy}/> :
      !data ? !error && <p role="status">Loading your plan…</p> : <>
      <form id="role-plan" onSubmit={configure} className={card}>
        <div className="grid gap-4 md:grid-cols-3 text-sm">
          <label>Target role<select className={field} name="role" defaultValue={profile.targetRoleId || ''} required>
            <option value="">Select a role</option>
            {roles.map(r => <option key={r._id} value={r._id}>{r.roleName}</option>)}
          </select></label>
          <label>Years of experience<input className={field} name="years" type="number" min="0" max="50" step="any" defaultValue={profile.yearsExperience} required/></label>
          <label>Relevant project count<input className={field} name="projects" type="number" min="0" max="100" defaultValue={profile.projectCount} required/></label>
        </div>
        <button disabled={busy} className={action}>Save plan</button>
      </form>
      {analysis && <>
        <div className="grid gap-5 lg:grid-cols-2">
          <section className={card}>
            <h2 className="font-semibold">{profile.targetRoleName} readiness</h2>
            <p className="text-4xl text-teal-300">{profile.readinessScore}/100</p>
            <p className="text-slate-300 text-sm">A planning estimate based on assessment coverage (60%), project count (20%), experience (10%) and résumé quality (10%). It does not predict hiring outcomes.</p>
            {Object.entries(labels).map(([key,label]) => <div key={key} className="measure text-sm">
              <span>{label}</span><progress aria-label={label} max="100" value={profile.readinessBreakdown[key]}/><span>{profile.readinessBreakdown[key]}/100</span></div>)}
            {!profile.evaluatedAt && <p className="text-sm text-amber-200">Résumé quality uses a provisional value until reviewed.</p>}
            <Link className="inline-block text-teal-200 underline" to="/dashboard/assessments">Review résumé</Link>
            <details><summary className="cursor-pointer">Readiness history</summary>
              {snapshots.slice().reverse().map(s => <p className="mt-2 text-sm" key={s._id || s.createdAt}>{new Date(s.createdAt).toLocaleString()} · {s.overall}/100</p>)}
            </details>
          </section>
          <section className={card}>
            <h2 id="skills" className="font-semibold">Skill requirements · {analysis.metCount}/{analysis.totalRequired} met</h2>
            <p className="text-sm text-slate-300">Choose your current level, then take the assessment. A self-report alone earns no assessed credit.</p>
            {analysis.gaps.map(g => <div key={g.skillId} className="border-t border-slate-700 pt-3">
              <h3 className="font-medium">{g.skillName} · {g.requiredLevel} required</h3>
              <p className="text-sm text-slate-300">Assessed · {g.currentLevel === 'none' ? 'Unverified' : g.currentLevel}</p>
              {g.weakTopics.length > 0 && <p className="text-sm text-amber-200">Review {g.weakTopics.join(', ')}</p>}
              <div className="flex flex-wrap gap-2 items-end">
                <select aria-label={g.skillName + ' level'} className="rounded-lg p-2 text-sm bg-slate-800 mt-2" value={selection[g.skillId] || g.claimedLevel || g.requiredLevel}
                  onChange={e => setSelection({...selection,[g.skillId]:e.target.value})}>
                  {levels.map(l => <option key={l}>{l}</option>)}
                </select>
                <button className="py-2 px-3 text-sm text-teal-200 border border-teal-700 rounded-lg" disabled={busy} onClick={() => begin(g)}>Assess {g.skillName}</button>
              </div>
            </div>)}
          </section>
        </div>
        <section className={card}>
          <h2 id="roadmap" className="text-xl font-semibold">Roadmap · {profile.completionPercentage}% complete</h2>
          <progress aria-label="Roadmap progress" className="w-full accent-teal-500" max="100" value={profile.completionPercentage}/>
          {profile.completionPercentage===100 && <p role="status">All milestones complete. Review your skills to plan what comes next.</p>}
          <p className="text-sm text-slate-300">Estimated study time · {profile.estimatedTotalWeeks} weeks. Checking milestones records progress only.</p>
          <div className="grid gap-5 md:grid-cols-2">
            {profile.roadmap.map((phase,i) => <section key={phase._id || phase.name} className="phaseCard space-y-3 rounded-xl bg-slate-950 p-4" data-phase={phase.status}>
              <progress aria-label={phase.name} value={phase.milestones.filter(m=>m.completed).length} max={phase.milestones.length||1}/>
              <h3 className="font-semibold">{phase.name} · {phase.status}</h3>
              <p className="text-sm text-teal-200">{phase.duration}</p>
              {phase.milestones.map((m,j) => <label key={m._id || m.title} className="flex gap-2 items-start text-sm">
                <input className="mt-1 shrink-0" type="checkbox" disabled={busy || phase.status === 'locked'} checked={m.completed}
                  onChange={e => toggle(i,j,e.target.checked)}/>{m.title}</label>)}
              {phase.projects.map(project => <p key={project} className="text-sm text-slate-400">{project}</p>)}
            </section>)}
          </div>
        </section>
      </>}
    </>}
  </div>;
}
