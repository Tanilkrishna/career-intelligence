import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Compass, Map, Search, FileCheck2, CheckCircle2 } from 'lucide-react';
import api from '../services/api/client';

export default function StudentOverview({ user, gaps, change, files, revision }) {
  const [profile,set] = useState(null);
  useEffect(() => {
    const c = new AbortController();
    api.get('/readiness/career/profile',{signal:c.signal}).then(r=>set(r.data)).catch(()=>{});
    return () => c.abort();
  },[]);
  const [projects,setProjects] = useState([]);
  useEffect(() => {
    const c = new AbortController();
    if (files != null) api.get('/hiring/candidate',{signal:c.signal})
      .then(r=>setProjects(r.data.projects)).catch(()=>setProjects([]));
    return () => c.abort();
  },[files, revision]);
  const milestones = profile?.roadmap?.flatMap(p=>p.milestones) || [];
  const next = profile?.roadmap?.find(p=>p.status==='active')?.milestones.find(m=>!m.completed);
  const done = milestones.filter(m=>m.completed).length;
  const [selection,select] = useState(0);
  const focus = gaps?.[selection];
  const handle = user.email?.split('@')[0];
  const name = /^[a-z]{2,18}$/i.test(handle || '') ? handle[0].toUpperCase()+handle.slice(1) : '';
  return <section className="student-home">
    <div className="welcome"><div><p>{user.targetRole || 'Your career'} · Student workspace</p>
      <h1>{name ? 'Welcome, '+name+'.' : 'Your learning dashboard'}</h1></div>
      <Link to="/dashboard/settings">Data and privacy</Link></div>
    <div className="road">
      <div><span><Map size={18}/> {milestones.length ? 'Your next milestone' : 'Your learning plan'}</span>
        <h2>{next?.title || (done && done===milestones.length ? 'Roadmap complete' : 'Choose your next skill')}</h2>
        <Link to="/dashboard/readiness">View skill tests and roadmap <ArrowRight size={17}/></Link></div>
      <div className="progress-meter" style={{'--fill':(profile?.completionPercentage || 0)+'%'}}>
        <strong>{profile?.completionPercentage || 0}%</strong><small>Roadmap</small>
      </div>
    </div>
    <div className="shortcuts">
      <Link to="/research"><Search/>Research a company</Link>
      <Link to="/dashboard/gaps"><Compass/>Compare a job posting</Link>
      <Link to="/dashboard/assessments"><FileCheck2/>Review your résumé</Link>
    </div>
    {projects.length > 0 && <div className="skill-focus">
      <h2>Project evidence</h2>
      <p>Expand a sampled project to see where its skills appear. Links open the current file on GitHub.</p>
      {projects.map(project=><details key={project.key}>
        <summary>{project.repo} · {[...new Set(project.sources.map(s=>s.skill))].join(', ')}</summary>
        {project.sources.map((source,i)=><a key={i} className="block py-2 underline break-all" href={source.url} target="_blank" rel="noreferrer">{source.skill} · {source.file}:{source.line}</a>)}
      </details>)}
    </div>}
    <div className="skill-focus">
      <h2>Skills to explore</h2>
      {files == null ? <p>Start with a public repository to see where your code matches your target role.</p> : <p>{files} files sampled. Private work and files outside the sample may be missed.</p>}
      {change && <p><CheckCircle2 size={16} className="inline"/> {change.added} new skills observed · {change.removed} no longer observed · {change.points} point change since the previous comparable scan</p>}
      <div className="chips">{gaps?.slice(0,8).map((g,i)=><button key={g.skillId} aria-pressed={selection===i} onClick={()=>select(i)}>{g.skill}</button>)}</div>
      {focus && <p aria-live="polite"><strong>{focus.skill}</strong> · {focus.reason}</p>}
      <details><summary>What the scanner checks</summary>Code checks cover React, Express, Mongoose and selected Node.js APIs. A match alone cannot establish authorship.</details>
    </div>
  </section>;
}
