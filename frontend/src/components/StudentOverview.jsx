import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Settings2, Clock3, CalendarDays, ArrowUpRight, Map, Compass, ScanLine, FileText, Sparkles, Bookmark, Mail, Search, ArrowRight, CheckCircle2, GitBranch, ChevronRight } from 'lucide-react';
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
  const [view, setView] = useState('Roadmap');
  const pending = milestones.filter(m=>!m.completed);
  const upcoming = (tracker.data || []).filter(j=>j.stage!=='Closed' && j.followUp)
    .sort((a,b)=>a.followUp.localeCompare(b.followUp));
  const progress = milestones.length ? Math.round(done * 100 / milestones.length) : 0;
  const shortcuts = [Compass, ScanLine, FileText, Map];
  return <section className="student-home studio">
    <div className="deskTitle">
      <div><small>{new Intl.DateTimeFormat('en',{weekday:'long',month:'long',day:'numeric'}).format(new Date())}</small>
        <h1>{name ? 'Welcome, '+name+'.' : 'Your learning dashboard'}</h1>
        <p>{user.targetRole?.replaceAll('-',' ') || 'Your career'} · {track}</p>
      </div>
      <Link to="/onboarding"><Settings2 size={16}/> Edit goals</Link>
    </div>
    <div className="deskGrid">
      <div className="focusBanner">
        <div className="eyeline"><Sparkles size={16}/> Today’s focus</div>
        <h2>{task}</h2>
        <p>{description}</p>
        <div className="focusCta"><Link to={to}>{cta} <ArrowRight size={16}/></Link>
          {user.dailyTime && <span><Clock3 size={15}/> {user.dailyTime} min goal</span>}
        </div>
      </div>
      <div className="tile goalMeter">
        <h2>Roadmap progress</h2>
        {plan.failed ? <button onClick={plan.retry}>Retry roadmap</button> :
        !profile ? <p role="status">Loading roadmap…</p> :
        <>
          <div className="dial" style={{'--arc':progress*3.6+'deg'}}><strong>{progress}%</strong><span>complete</span></div>
          <p>{milestones.length ? done+' of '+milestones.length+' milestones' : 'Start with a skill check'}</p>
          <Link to="/dashboard/readiness#roadmap">View roadmap <ChevronRight size={15}/></Link>
        </>}
      </div>
      <div className="tile agenda">
        <div className="tileHead"><h2>Up next</h2>
          <div className="railSwitch">{['Roadmap','Follow-ups'].map(v=>
            <button key={v} aria-pressed={v===view} onClick={()=>setView(v)}>{v}</button>)}</div>
        </div>
        {view==='Roadmap' ? <>
          {pending.slice(0,3).map((m,i)=><Link className="agendaItem" key={i} to="/dashboard/readiness#roadmap">
            <span className="num">0{i+1}</span><strong>{m.title}</strong><ChevronRight size={17}/></Link>)}
          {!pending.length && <Link className="agendaItem" to="/dashboard/readiness"><Map size={20}/>{complete?'All milestones complete. Review your progress':'Build your roadmap'}<ChevronRight size={17}/></Link>}
        </> : <>
          {upcoming.slice(0,3).map(j=><Link className="agendaItem" key={j.id} to="/dashboard/tracker">
            <CalendarDays size={18}/><strong>{j.company} · {j.title}</strong><time className={j.followUp<=today?'urgent':''}>{j.followUp}</time></Link>)}
          {!upcoming.length && <Link className="agendaItem" to="/dashboard/tracker"><CalendarDays size={18}/>Schedule a follow-up<ChevronRight size={17}/></Link>}
        </>}
      </div>
      <div className="tile inbox">
        <h2>Job activity</h2>
        <Link to="/dashboard/tracker"><Bookmark size={18}/><span>Applications<small>{due ? due+(due===1?' follow-up due':' follow-ups due') : 'Manage your shortlist'}</small></span><b>{tracker.data?.length ?? '–'}</b></Link>
        <Link to="/access"><Mail size={18}/><span>Invitations<small>Review sharing requests</small></span><b>{waiting ?? '–'}</b></Link>
        <Link to="/jobs"><Search size={18}/> Discover jobs <ArrowUpRight size={17}/></Link>
      </div>
    </div>
    <div className="toolShelf">{links.map(([url,label],i)=>{
      const Icon=shortcuts[i];
      if (url === to.split('#')[0]) return <button key="scan" onClick={()=>document.querySelector('#scanner input')?.focus()}><GitBranch size={18}/>Scan GitHub project<ArrowUpRight size={14}/></button>
      return <Link key={url} to={url}><Icon size={18}/>{label}<ArrowUpRight size={14}/></Link>
    })}</div>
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
