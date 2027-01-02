import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, FolderGit2, ShieldCheck } from 'lucide-react';
import api from '../services/api/client';
import { SiteHeader } from './Frame';
import { currentUser, workspace } from '../navigation';

export default function PublicProfile() {
  const {username} = useParams();
  const [result,setResult] = useState({});
  const [revision,retry] = useState(0);
  useEffect(()=>{
    const controller = new AbortController();
    setResult({});
    api.get('/users/profile/'+encodeURIComponent(username),{signal:controller.signal})
      .then(({data})=>{if(!controller.signal.aborted)setResult({username,data:data.data})})
      .catch(error=>{
        if(!controller.signal.aborted)setResult({username,status:error.response?.status || 503});
      });
    return ()=>controller.abort();
  },[username,revision]);
  return <div className="portfolio"><SiteHeader/><main>
    {result.username!==username ? <p role="status">Loading profile…</p> : result.data?.user ?
      <Highlights data={result.data}/> :
      <div className="emptyProfile"><ShieldCheck size={38}/>
        <h1>{result.status===401?'Sign in to view profiles':result.status>=500?'This profile couldn’t load':'Profile not found or private'}</h1>
        {result.status>=500 && <button onClick={()=>retry(n=>n+1)}>Try again</button>}
        <Link to="/">Back to Home</Link>
      </div>}
  </main></div>;
}

function Highlights({data}) {
  const {user,careerScore,topSkills=[],activeProjects=[],completedProjects=[]}=data;
  const history=careerScore?.history||[];
  const role=currentUser()?.accessRole;
  return <>
    <div className="profileMast">
      <small>Career profile</small>
      <h1>{user.username || 'Candidate'}</h1>
      <p>{[user.targetRole,user.experienceLevel,user.streakCount>0 && user.streakCount+' day streak'].filter(Boolean).join(' · ')}</p>
    </div>
    <div className="portfolioGrid">
      <section><h2>Skills</h2>
        {!topSkills.length && <p>No skill results shared yet.</p>}
        {topSkills.map((s,i)=><div className="profileSkill" key={i}>
          <b>{s.skillId?.name || 'Skill'}</b><span>{s.level}</span>
          <progress aria-label={s.skillId?.name || 'Skill score'} max="100" value={s.score}/><strong>{s.score}</strong>
        </div>)}
      </section>
      <section><h2>Role score</h2>
        <strong className="bigScore">{careerScore?.readinessPercentage!=null?careerScore.readinessPercentage+'%':'No score yet'}</strong>
        <p>A snapshot of role alignment. Review the work with the candidate before drawing conclusions.</p>
        {!!history.length && <details><summary>Score history</summary>
          {history.map((run,i)=><div className="profileSkill" key={i}>Run {i+1}<progress aria-label={'Run '+(i+1)} max="100" value={run.score}/>{run.score}</div>)}
        </details>}
      </section>
      <section><h2>Project highlights</h2>
        {!activeProjects.length && !completedProjects.length && <p>No projects to display yet.</p>}
        {activeProjects.map((p,i)=><div className="profileSkill" key={i}><FolderGit2 size={18}/><b>{p.title}</b>
          <progress aria-label={p.title} max="100" value={p.progress}/>{p.progress}%</div>)}
        {completedProjects.map((p,i)=><div className="profileSkill" key={i}><CheckCircle2 size={18}/><b>{p.title}</b>
          <span>Completed {p.completedAt && new Date(p.completedAt).toLocaleDateString()}</span></div>)}
      </section>
      <section><h2>Discuss a project</h2><p>Ask which part the candidate implemented and what they would change today.</p>
        <Link to={role?workspace(role):'/login'}>{role?'Return to workspace':'Sign in'}</Link>
      </section>
    </div>
  </>;
}
