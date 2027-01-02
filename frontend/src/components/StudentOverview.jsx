import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Mail, Search, ArrowRight, CheckCircle2, GitBranch, ChevronRight } from 'lucide-react';
import api from '../services/api/client';

const actions = {
  apply: ['Job search','Check a posting against your work','Find the requirements you can already support and the ones you should explain.', '/dashboard/gaps','Compare a job posting'],
  switch: ['Career change','Explore a role in your new field','Research a company and see which skills transfer to your next role.', '/research','Research a company'],
  improve: ['Skill development','Test a skill in your target role','Choose a level to check what you understand and where to practise.', '/dashboard/readiness#skills','Choose an assessment'],
};
const links = [['/research','Research a company'],['/dashboard/gaps','Compare a job posting'],['/dashboard/assessments','Review your résumé'],['/dashboard/readiness','View skill tests and roadmap']];

function usePanel(path, revision) {
  const [retry,refresh] = useState(0);
  const [result,set] = useState({});
  useEffect(() => {
    const c = new AbortController();
    set({});
    if (path) api.get(path,{signal:c.signal,timeout:15000})
      .then(r=>{if (!c.signal.aborted) set({data:r.data});})
      .catch(()=>{if (!c.signal.aborted) set({failed:true});});
    return () => c.abort();
  },[path,revision,retry]);
  return {...result,retry:()=>refresh(n=>n+1)};
}

export default function StudentOverview({ user, gaps=[], change, files, revision }) {
  const plan = usePanel('/readiness/career/profile');
  const work = usePanel('/hiring/candidate',revision);
  const tracker = usePanel('/users/me/tracker');
  const waiting = work.data?.invites?.filter(i => i.status === 'invited').length;
  const today = new Date().toLocaleDateString('sv-SE');
  const due = tracker.data?.filter(j => j.stage !== 'Closed' && j.followUp && j.followUp <= today).length;
  const profile = plan.data;
  const projects = work.data?.projects || [];
  const milestones = profile?.roadmap?.flatMap(p=>p.milestones) || [];
  const next = profile?.roadmap?.find(p=>p.status==='active')?.milestones.find(m=>!m.completed);
  const done = milestones.filter(m=>m.completed).length;
  const complete = done>0 && done===milestones.length;
  const [selection,select] = useState(0);
  const focus = gaps?.[selection] || gaps?.[0];
  const handle = user.email?.split('@')[0];
  const name = /^[a-z]{2,18}$/i.test(handle || '') ? handle[0].toUpperCase()+handle.slice(1) : '';
  const [track,task,description,to,cta] = actions[user.careerGoal] || [
    'Learning', complete ? 'All milestones complete' : next?.title || 'Choose your next skill',
    complete ? 'Review your progress and choose another challenge.' :
    next ? 'Continue the first unfinished step in your active roadmap phase.' : 'Set a target and check your skills to get a personal plan.',
    next ? '/dashboard/readiness#roadmap' : '/dashboard/readiness',next ? 'Continue roadmap' : 'Open readiness plan'
  ];
  return <section className="student-home">
    <div className="welcome"><div><p>{user.targetRole || 'Your career'} · {track}</p>
      <h1>{name ? 'Welcome, '+name+'.' : 'Your learning dashboard'}</h1></div>
      <Link to="/onboarding">Edit goals</Link></div>
    <div className="candidateActions">
      <Link to="/dashboard/tracker"><Bookmark aria-hidden="true" size={20}/><strong>{tracker.data?.length ?? '–'} {tracker.data?.length === 1 ? 'application' : 'applications'}</strong>
        <span>{due ? due + (due === 1 ? ' follow-up due' : ' follow-ups due') : 'Manage your shortlist'}</span></Link>
      <Link to="/access"><Mail aria-hidden="true" size={20}/><strong>{waiting ?? '–'} open {waiting === 1 ? 'invitation' : 'invitations'}</strong>
        <span>Review sharing requests</span></Link>
      <Link to="/jobs"><Search aria-hidden="true" size={20}/><strong>Discover jobs</strong><span>Browse roles or import a list</span></Link>
    </div>
    <div className="road">
      <div><span>{complete && <CheckCircle2 size={17}/>}Today’s next step · {user.dailyTime ? user.dailyTime+' min daily goal' : 'Your plan'}</span>
        <h2>{task}</h2><p>{description}</p>
        <Link to={to}>{cta} <ArrowRight size={17}/></Link></div>
      {milestones.length>0 && <div className="progress-meter" style={{'--fill':profile.completionPercentage+'%'}}>
        <strong>{profile.completionPercentage}%</strong><small>{done} of {milestones.length} steps</small>
      </div>}
    </div>
    {plan.failed && <p role="alert">Roadmap unavailable. <button className="underline" onClick={plan.retry}>Retry roadmap</button></p>}
    <div className="quick-links">{links.filter(([url])=>url!==to.split('#')[0]).map(([url,label])=>
      <Link key={url} to={url}>{label}<ChevronRight size={15}/></Link>)}</div>
    <div className="skill-focus">
      <h2>Skills to explore</h2>
      <p>{files == null ? 'Scan a public repository below to see what your code demonstrates.' : files+' files sampled. Private work and files outside the sample may be missed.'}</p>
      {change && <p><CheckCircle2 size={16} className="inline"/> {change.added} newly observed · {change.removed} no longer observed · {change.points>0?'+':''}{change.points} points since your last comparable scan</p>}
      <div className="chips">{gaps?.slice(0,8).map((g,i)=><button key={g.skillId} aria-pressed={focus===g} onClick={()=>select(i)}>{g.skill}</button>)}</div>
      {focus && <div aria-live="polite">
        <p><strong>{focus.skill}</strong> · {files==null?'Part of your target role. No sample yet.':focus.reason}</p>
        {files!=null && focus.hasScore && focus.targetScore>0 && <>
          <progress max="100" value={focus.userScore} aria-label={focus.skill+' code evidence'}/>
          <p>Code evidence {focus.userScore}/100 · Role target {focus.targetScore}/100. Based on patterns in sampled files.</p>
        </>}
      </div>}
      <details><summary>What the scanner checks</summary>React, Express, Mongoose and selected Node.js APIs. A missing match does not mean you lack a skill.</details>
    </div>
    {files!=null && <div className="skill-focus">
      <h2>Project evidence</h2>
      {work.failed ? <button onClick={work.retry}>Retry project references</button> : !work.data ?
        <p role="status">Loading references…</p> : !projects.length ? <p>No supported code references in this sample. Try another public project.</p> :
        <p>GitHub links show the latest files, which may have changed since the scan.</p>}
      {projects.map(project=><details key={project.key}>
        <summary><GitBranch className="inline" size={16}/> {project.repo} · {[...new Set(project.sources.map(s=>s.skill))].join(', ')}</summary>
        {project.sources.map((source,i)=><a key={i} className="block py-2 underline break-all" href={source.url} target="_blank" rel="noreferrer">{source.skill} · {source.file}:{source.line}</a>)}
      </details>)}
    </div>}
  </section>;
}
