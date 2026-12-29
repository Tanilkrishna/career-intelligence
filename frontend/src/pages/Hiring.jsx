import { Brand, Theme } from '../Experience';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BriefcaseBusiness, ShieldCheck } from 'lucide-react';
import api from '../services/api/client';
import './hiring.css';

const base = '/hiring/';
const titles = { candidate: 'Hiring & access', admin: 'Access administration', workspace: 'Recruiter workspace' };
const date = value => new Date(value).toLocaleDateString();
const submit = handler => e => {
  e.preventDefault();
  handler(Object.fromEntries(new FormData(e.currentTarget)));
};

function Sources({ sources }) {
  return <details><summary>Review {sources.length} code references</summary>
    {sources.map((s,i) => <p key={i}><a href={s.url} target="_blank" rel="noreferrer">{s.skill} · {s.file}:{s.line}</a> · {s.pattern} {s.sha && ' · blob ' + s.sha.slice(0,8)}</p>)}
    <small>Links open the current GitHub file. Its contents may have changed since scanning.</small>
  </details>;
}

function Candidate({ data, post }) {
  const status = data.application?.status;
  return <>
    <section><h2>Interview invitations</h2>
      <p>Only the inviting recruiter receives a snapshot of your selected project references. Your résumé, learning history and quizzes stay private. Sharing expires with the invitation.</p>
      {!data.invites.length && <p>No invitations yet. Ask the recruiter to use your account email.</p>}
      {data.invites.map(i => <article key={i._id}>
        <span className="tag" data-state={i.status}>{i.status}</span><h3>{i.job.title} · {i.job.org}</h3>
        <p>{i.recruiter.email} · Expires {date(i.expires)}</p>
        <details><summary>Position description</summary>{i.job.description}</details>
        {i.status === 'invited' && <>
          {!data.projects.length && <p><Link to="/dashboard">Scan a GitHub project</Link> with supported code patterns to share evidence.</p>}
          {data.projects.map(p => <div key={p.key}><h3>{p.repo}</h3><Sources sources={p.sources}/>
            <button onClick={() => window.confirm('Share these references with '+i.recruiter.email+' for this position?') && post('candidate/'+i._id,{action:'share',key:p.key})}>Share {p.repo}</button></div>)}
          <button className="quiet" onClick={() => post('candidate/'+i._id,{action:'decline'})}>Decline invitation</button>
        </>}
        {i.status === 'shared' && <><p>{i.project.repo} · Shared {date(i.sharedAt)}. Deleting a scan does not revoke this snapshot.</p>
          <button className="quiet" onClick={() => window.confirm('Remove access and delete the interview report?') && post('candidate/'+i._id,{action:'withdraw'})}>Withdraw sharing</button></>}
      </article>)}
    </section>
    <section><h2>Request recruiter access</h2>
      <p>Use your existing login. An administrator checks identity and affiliation before granting access. Approval signs you out on every device and switches your dashboard.</p>
      {status && <span className="tag">{status}</span>}
      {status !== 'pending' && <form onSubmit={submit(form => post('request',form))}>
        <label>Company name<input required name="company" maxLength="90"/></label>
        <label>Company website<input required name="website" type="url" placeholder="https://example.org"/></label>
        <label>Professional affiliation<textarea required name="evidence" maxLength="500" placeholder="Work email and a public directory or professional profile. Omit sensitive documents."/></label>
        <button>Submit for verification</button>
      </form>}
    </section>
  </>;
}

function Admin({ data, post }) {
  const [query,search] = useState('');
  const [filter,choose] = useState('all');
  const accounts = data.accounts.filter(a => (filter === 'all' || filter === (a.suspended ? 'suspended' : a.application.status)) &&
    [a.email,a.application.company,a.organization].some(value=>value?.toLowerCase().includes(query.trim().toLowerCase())));
  return <>
    <section><h2>Recruiter requests · {data.accounts.filter(a => a.application.status === 'pending').length} pending</h2>
      <p>Verify control of the account email and company affiliation independently. Use the verified company domain as the organization ID. Matching IDs share job descriptions.</p>
      <div className="filters">
        <label>Search accounts<input type="search" placeholder="Name of company or email" value={query} onChange={e=>search(e.target.value)}/></label>
        <label>Request status<select value={filter} onChange={e=>choose(e.target.value)}>{['all','pending','approved','rejected','revoked','suspended'].map(f=><option key={f} value={f}>{f==='all'?'All requests':f.charAt(0).toUpperCase()+f.slice(1)}</option>)}</select></label>
      </div>
      {!accounts.length && <p>No matching accounts.</p>}
      {accounts.map(a => {
        const decide = (action, fields = {}) => window.confirm(action+' access for '+a.email+'?') && post('admin/'+a._id,{action,...fields});
        return <article key={a._id}>
          <span className="tag" data-state={a.suspended?"suspended":a.application.status}>{a.suspended ? 'suspended' : a.application.status}</span>
          <h3>{a.email} · {a.application.company}</h3>
          <p>{a.application.website} · {a.application.evidence}</p>
          {a.application.status === 'pending' && <form onSubmit={submit(({organization}) => decide('approve',{organization,verified:true}))}>
            <label>Verified organization ID<input required name="organization" placeholder="example.org"/></label>
            <label><input type="checkbox" required/> I verified email ownership and affiliation</label>
            <div><button>Approve</button><button className="quiet" type="button" onClick={() => decide('reject')}>Reject</button></div>
          </form>}
          {a.accessRole === 'recruiter' && <button onClick={() => decide('revoke')}>Revoke recruiter access</button>}
          <button className="quiet" onClick={() => decide(a.suspended?'restore':'suspend')}>{a.suspended?'Restore as candidate':'Suspend account'}</button>
          <details><summary>Access history</summary>{a.accessLog.map((e,i) => <p key={i}>{new Date(e.at).toLocaleString()} · {e.action} {e.organization} · {e.actor}</p>)}</details>
        </article>;
      })}
    </section>
    <section><h2>Activity summary</h2>
      <p>Counts from the latest {data.events.length} recorded actions. Repeat actions count separately.</p>
      <div className="activity-counts">{[['invite','Invitations'],['share','Projects shared'],['open guide','Guide views'],['save notes','Reports saved'],['withdraw','Withdrawals']].map(([action,label])=>{
        const n = data.events.filter(e=>e.action===action).length;
        return <div key={action}><span>{label}</span><progress aria-label={label} max={data.events.length||1} value={n}/><strong>{n}</strong></div>;
      })}</div>
    </section>
    <section><h2>Recent activity</h2>{data.events.map(e => <p key={e._id}>{new Date(e.at).toLocaleString()} · {e.actor?.email} · {e.action} · {e.item}</p>)}</section>
  </>;
}

function Guide({ report, save, close }) {
  const [notes,setNotes] = useState(() => report.guide.questions.map((_,i) => report.notes[i] || {rating:'Unreviewed',note:''}));
  const edit = (index, changes) => setNotes(notes.map((n,i) => i === index ? {...n,...changes} : n));
  return <section>
    <button className="quiet" onClick={close}>← All applications</button>
    <h2>{report.job.title} · {report.email}</h2>
    <p>{report.project.repo} · {report.guide.method} · Private interview guide</p>
    <p>Ask about the candidate’s contribution and how they verified their work. Code matches cannot determine authorship or AI use. Missing public evidence means unknown.</p>
    <Sources sources={report.project.sources}/>
    {report.guide.questions.map((q,i) => <article key={i}>
      <span className="tag">{i+1} / 7 · {q.topic}</span>
      <h3>{q.question}</h3>
      <a href={q.source.url} target="_blank" rel="noreferrer">Inspect reference ↗</a>
      <p><strong>Listen for</strong> · {q.rubric}</p>
      <details><summary>Follow-up question</summary>{['Clarify','Partial'].includes(notes[i].rating) ? q.probe : q.follow}</details>
      <label>Observation<select value={notes[i].rating} onChange={e => edit(i,{rating:e.target.value})}>
        {['Unreviewed','Demonstrated','Partial','Clarify'].map(s => <option key={s}>{s}</option>)}
      </select></label>
      <label>Private notes<textarea value={notes[i].note} maxLength="1200" onChange={e => edit(i,{note:e.target.value})}/></label>
    </article>)}
    <button onClick={() => save(notes)}>Save private report</button>
  </section>;
}

function Workspace({ data, post, open }) {
  const [query,search] = useState('');
  const [selection, setSelection] = useState('');
  const job = data.jobs.find(j => j._id === selection) || data.jobs[0];
  const reviews = data.reviews.filter(r => r.job === job?._id);
  const visible = reviews.filter(r=>r.email.toLowerCase().includes(query.trim().toLowerCase()));
  const compared = visible.filter(r=>r.guide?.rows?.length);
  return <>
    <section><span className="tag">{data.org}</span>
      <h2>Positions · {data.jobs.length}</h2>
      <details open={!job}><summary>Create a position</summary>
        <form onSubmit={submit(form => post('jobs',form,created => setSelection(created._id)))}>
          <label>Position title<input required name="title" maxLength="100"/></label>
          <label>Job description<textarea required minLength="15" maxLength="12000" name="description" rows="5" placeholder="Include required and preferred skills"/></label>
          <button>Create position</button>
        </form>
      </details>
      {job && <>
        <label>Current position<select value={job._id} onChange={e => { setSelection(e.target.value); search(''); }}>{data.jobs.map(j => <option key={j._id} value={j._id}>{j.title}</option>)}</select></label>
        <details><summary>Job description</summary>{job.description}</details>
        {job.skills.map(s => <span className="tag" key={s.name}>{s.name} · {s.priority}</span>)}
        {!job.skills.length && <p>No recognized requirements. Review the description manually.</p>}
        <form onSubmit={submit(form => post('invite',{...form,job:job._id}))}>
          <label>Candidate account email<input required type="email" name="email"/></label>
          <button>Send in-app invitation</button>
        </form>
      </>}
    </section>
    {job && <section><h2>Applications · {reviews.length}</h2>
      <p>Compare evidence for this position. A match shows a sampled code pattern. Unknown means no matching reference was shared.</p>
      <label>Find an applicant<input type="search" placeholder="Search by email" value={query} onChange={e=>search(e.target.value)}/></label>
      {!visible.length && <p>{reviews.length ? 'No matching applicants.' : 'Invite a candidate above to start a review.'}</p>}
      {compared.length > 1 && <div className="matrix" tabIndex="0" role="region" aria-label="Evidence comparison">
        <table><caption>Evidence from opened reports</caption><thead><tr><th scope="col">Applicant</th>{job.skills.map(s=><th scope="col" key={s.name}>{s.name}</th>)}</tr></thead>
        <tbody>{compared.map(r=><tr key={r._id}><th scope="row">{r.email}</th>{job.skills.map(s=><td key={s.name}>{r.guide.rows.find(row=>row.name===s.name)?.found?'Matched':'Unknown'}</td>)}</tr>)}</tbody></table>
      </div>}
      {visible.map(r => <article key={r._id}><span className="tag" data-state={r.status}>{r.status}</span>
        <h3>{r.email}</h3><p>{r.project?.repo} · Expires {date(r.expires)}</p>
        {r.guide?.rows.map(row => <span key={row.name} className={'tag '+(row.found?'':'unknown')}>{row.name} · {row.found?'Matched':'Unknown'}</span>)}
        {r.status === 'shared' && <div><button onClick={() => open(r._id)}>Open interview guide</button></div>}
      </article>)}
    </section>}
  </>;
}

export default function Hiring({mode}) {
  const [data,setData] = useState(null);
  const [report,setReport] = useState(null);
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState('');
  async function load() {
    const {data: next} = await api.get(base+mode);
    setData(next);
    if (mode === 'workspace') setReport(old => next.reviews.some(r => r._id === old?._id && r.status === 'shared') ? old : null);
  }
  useEffect(() => {
    const refresh = () => load().catch(() => { setReport(null); setMessage('Could not refresh. Check your connection.'); });
    refresh();
    const timer = setInterval(refresh,20000);
    return () => clearInterval(timer);
  },[mode]);
  async function run(task) {
    setBusy(true); setMessage('');
    try { await task(); await load(); }
    catch(e) {
      if (e.response?.status === 404) setReport(null);
      setMessage(e.response?.data?.message || 'Unable to complete request. Please refresh and try again.');
    } finally { setBusy(false); }
  }
  const post = (path,form,done) => run(async () => {
    const response = await api.post(base+path,form);
    done?.(response.data);
    setMessage('Saved successfully.');
  });
  const open = id => run(async () => {
    setReport((await api.post(base+'review/'+id)).data);
    window.scrollTo(0,0);
  });
  async function logout() {
    try { await api.post('/auth/logout'); } finally {
      localStorage.removeItem('user'); localStorage.removeItem('token');
      sessionStorage.removeItem('companyJob'); window.location.replace('/login');
    }
  }
  return <main className="hiring"><div className="wrap">
    <header><Brand/><Theme/>
      <div>{mode === 'candidate' ? <Link to="/dashboard">Dashboard</Link> : <Link to="/research">Research</Link>} <button className="quiet" onClick={logout}>Sign out</button></div>
    </header>
    <h1>{titles[mode]}</h1>
    <p className="identity"><ShieldCheck size={18}/> {JSON.parse(localStorage.getItem('user') || '{}').email}</p>
    <div role="status">{busy ? 'Working…' : message}</div>
    {data && mode !== 'candidate' && !report && <div className="metrics">
      {(mode==='admin' ? [['Requests',data.accounts.length],['Pending verification',data.accounts.filter(a=>a.application.status==='pending').length],['Recruiters',data.accounts.filter(a=>a.accessRole==='recruiter').length]] :
      [['Open positions',data.jobs.length],['Awaiting consent',data.reviews.filter(r=>r.status==='invited').length],['Shared projects',data.reviews.filter(r=>r.status==='shared').length]]).map(([label,n])=><div key={label}><strong>{n}</strong>{label}</div>)}
    </div>}
    <fieldset disabled={busy}>
      {!data ? <p>Loading workspace…</p> : mode === 'candidate' ? <Candidate data={data} post={post}/> :
        mode === 'admin' ? <Admin data={data} post={post}/> :
        report ? <Guide key={report._id} report={report} close={() => setReport(null)}
          save={notes => run(async () => { await api.put(base+'review/'+report._id,notes); setMessage('Private report saved.'); })}/> :
          <Workspace data={data} post={post} open={open}/>}
    </fieldset>
  </div></main>;
}
