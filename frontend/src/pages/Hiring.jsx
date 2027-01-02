import { Brand, Theme } from '../Experience';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Search, Archive, CalendarClock, FolderCheck, Mail, ShieldCheck } from 'lucide-react';
import api from '../services/api/client';
import './hiring.css';
import './workspace.css';

const queueIcons = {Shared: FolderCheck, Invited: Mail, 'Due soon': CalendarClock, Closed: Archive};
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
    <section className="inviteInbox"><div className="tileHead"><h2>Interview invitations</h2>
      <span className="tag">{data.invites.filter(i=>i.status==='invited').length} awaiting a reply</span></div>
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
    <section id="activity"><h2>Activity summary</h2>
      <p>Counts from the latest {data.events.length} recorded actions. Repeat actions count separately.</p>
      <div className="activity-counts">{[['invite','Invitations'],['share','Projects shared'],['open guide','Guide views'],['save notes','Reports saved'],['withdraw','Withdrawals']].map(([action,label])=>{
        const n = data.events.filter(e=>e.action===action).length;
        return <div key={action}><span>{label}</span><progress aria-label={label} max={data.events.length||1} value={n}/><strong>{n}</strong></div>;
      })}</div>
    </section>
    <section id="history"><h2>Recent activity</h2>
      {!data.events.length && <p>No activity recorded yet.</p>}
      <ol>{data.events.map(e => <li key={e._id}><time>{new Date(e.at).toLocaleString()}</time><strong>{e.action}</strong><span>{e.actor?.email} · {e.item}</span></li>)}</ol></section>
  </>;
}

function Guide({ report, save, close, reviews, open, dirty, setDirty }) {
  const [notes,setNotes] = useState(() => report.guide.questions.map((_,i) => report.notes[i] || {rating:'Unreviewed',note:''}));
  const [page,select] = useState(0);
  const [panel,show] = useState('Interview');
  const questions = report.guide.questions;
  const q = questions[page];
  const recorded = notes.filter(n=>n.rating !== 'Unreviewed' || n.note.trim()).length;
  const edit = changes => {
    setNotes(current=>current.map((n,i)=>i===page ? {...n,...changes} : n));
    setDirty(true);
  };
  const others = reviews.filter(r=>r.status==='shared' && r.job===report.job._id);
  return <section className="guide">
    <div className="guide-head">
      <button className="quiet" onClick={close}>← Applications</button>
      {others.length>1 && <label>Switch applicant
        <select value={report._id} onChange={e=>open(e.target.value)}>
          {others.map(r=><option key={r._id} value={r._id}>{r.email}</option>)}
        </select>
      </label>}
    </div>
    <h2>{report.email}</h2>
    <p>{report.job.title} · {report.project.repo} · Consent expires {date(report.expires)}</p>
    <div className="guide-nav" role="group" aria-label="Report view">
      {['Overview','Projects','Interview','Notes'].map(name=><button key={name} aria-pressed={name===panel} onClick={()=>show(name)}>{name}</button>)}
    </div>
    {panel==='Overview' && <>
      <h3>Evidence against the position</h3>
      <p>{report.guide.method}. Missing public evidence means unknown. Code patterns cannot establish authorship or AI use.</p>
      {report.guide.rows.length===0 && <p>No recognized skills. Review the project and job description together.</p>}
      {report.guide.rows.map(row=><p key={row.name}>{row.name} · {row.priority} · {row.found?'Matched':'Unknown'}</p>)}
      <details><summary>Job description</summary>{report.job.description}</details>
    </>}
    {panel==='Projects' && <><h3>{report.project.repo}</h3><Sources sources={report.project.sources}/></>}
    {panel==='Interview' && <article key={page} className="prompt">
      <div className="question-index" role="group" aria-label="Interview questions">
        {questions.map((question,i)=><button key={i} aria-pressed={page===i} aria-label={'Question '+(i+1)+' · '+question.topic} onClick={()=>select(i)}>{i+1}</button>)}
      </div>
      <div aria-live="polite">
        <progress aria-label="Interview position" value={page+1} max={questions.length}/>
        <p>Question {page+1} of {questions.length} · {q.topic}</p>
        <h3>{q.question}</h3>
      </div>
      <a href={q.source.url} target="_blank" rel="noreferrer">Inspect reference ↗</a>
      <p><strong>Listen for</strong> · {q.rubric}</p>
      <details><summary>Follow-up question</summary>{['Clarify','Partial'].includes(notes[page].rating) ? q.probe : q.follow}</details>
      <label>Observation<select aria-label="Observation" value={notes[page].rating} onChange={e=>edit({rating:e.target.value})}>
        {['Unreviewed','Demonstrated','Partial','Clarify'].map(s=><option key={s}>{s}</option>)}
      </select></label>
      <label>Private notes<textarea value={notes[page].note} maxLength="1200" placeholder="Record what the candidate demonstrated." onChange={e=>edit({note:e.target.value})}/></label>
      <button disabled={page===0} className="quiet" onClick={()=>select(page-1)}>Previous</button>
      {page+1<questions.length ? <button onClick={()=>select(page+1)}>Next question →</button> :
        <button onClick={()=>show('Notes')}>Review notes</button>}
    </article>}
    {panel==='Notes' && <>
      <h3>Private observations · {recorded} of {questions.length} recorded</h3>
      {notes.map((n,i)=><article key={i}>
        <strong>{i+1}. {questions[i].topic} · {n.rating}</strong>
        <p className="whitespace-pre-wrap">{n.note || 'No note yet.'}</p>
        <button className="quiet" onClick={()=>{select(i);show('Interview');}}>Edit question {i+1}</button>
      </article>)}
    </>}
    <div className="save-bar"><span role="status">{dirty?'Unsaved changes':'Private to you'}</span>
      <button className={panel==='Notes'?'':'quiet'} onClick={()=>save(notes)}>Save private report</button></div>
  </section>;
}

function Workspace({ data, post, open }) {
  const [query,search] = useState('');
  const [status,filter] = useState('all');
  const [order,sort] = useState('activity');
  const [selection, setSelection] = useState('');
  const [queue, setQueue] = useState('Shared');
  const now = Date.now();
  const queues = {
    Shared: data.reviews.filter(r => r.status === 'shared'),
    Invited: data.reviews.filter(r => r.status === 'invited'),
    'Due soon': data.reviews.filter(r => ['shared','invited'].includes(r.status) &&
      new Date(r.expires) > now && new Date(r.expires) - now <= 7 * 86400000),
    Closed: data.reviews.filter(r => ['declined','withdrawn','expired'].includes(r.status)),
  };
  const [limit, show] = useState(4);
  function focusPosition(review) {
    setSelection(review.job);
    search(review.email);
    filter('all');
    requestAnimationFrame(() => document.getElementById('position-applications')?.focus());
  }
  const job = data.jobs.find(j => j._id === selection) || data.jobs[0];
  const reviews = data.reviews.filter(r => r.job === job?._id);
  const visible = reviews.filter(r=>(status==='all' || r.status===status) &&
    [r.email,r.project?.repo].some(value=>value?.toLowerCase().includes(query.trim().toLowerCase())));
  if (order==='email') visible.sort((a,b)=>a.email.localeCompare(b.email));
  if (order==='expires') visible.sort((a,b)=>new Date(a.expires)-new Date(b.expires));
  const compared = visible.filter(r=>r.guide?.rows?.length);
  const [term,setTerm] = useState('');
  const positionTitle = review => data.jobs.find(j => j._id === review.job)?.title || 'Position unavailable';
  const matches = queues[queue].filter(r=>[r.email,r.project?.repo,positionTitle(r)]
    .some(value=>value?.toLowerCase().includes(term.trim().toLowerCase())))
    .sort((a,b)=>new Date(a.expires)-new Date(b.expires));
  return <>
    <div id="queue" className="pipeline">
      <section className="reviewQueue">
        <div className="tileHead"><div>
          <span className="workLabel">{data.org} · All positions</span>
          <h2>Review queue</h2>
        </div>
        <button className="newRole" onClick={() => {
          document.getElementById('position-form').open = true;
          document.querySelector('#position-form input').focus();
        }}>+ Create a position</button></div>
        <div className="workStats" role="group" aria-label="Filter review queue">
          {Object.entries(queues).map(([label, rows]) => {
            const Icon = queueIcons[label];
            return <button key={label} aria-pressed={queue === label} onClick={() => {setQueue(label); show(4);}}>
              <Icon size={18} aria-hidden="true"/>{label}<strong>{rows.length}</strong>
            </button>;
          })}
        </div>
        <label className="queueSearch"><Search size={17}/>
          <input type="search" aria-label="Search review queue" value={term} placeholder="Search by email, position or project"
            onChange={e=>{setTerm(e.target.value);show(4)}}/>
        </label>
        <p className="queueHint">{queue==='Due soon'?'Active invitations and project shares expiring in the next seven days.':queue==='Closed'?'Declined, expired and withdrawn requests.':'Earliest expiry first'}</p>
        {!matches.length && <div className="blankQueue" role="status"><FolderCheck size={30}/>
          <h3>{term?'No matching reviews':queue==='Shared'?'No shared projects yet':'Nothing in this group'}</h3>
          {term ? <button className="quiet" onClick={()=>setTerm('')}>Clear search</button> :
          queue==='Shared' && (queues.Invited.length ?
            <button className="quiet" onClick={()=>setQueue('Invited')}>Check outstanding invitations</button> :
            <p>{job?'Choose a position to invite your first candidate.':'Create a position to start inviting candidates.'}</p>)}
        </div>}
        {matches.slice(0,limit).map(r =>
          <div className="queueRow" key={r._id}>
            <span className="portrait" aria-hidden="true">{r.email.slice(0,2).toUpperCase()}</span>
            <div><b>{r.email}</b><p>{positionTitle(r)} · {r.status}</p></div>
            <time>{date(r.expires)}</time>
            {r.status === 'shared' ? <button onClick={() => open(r._id)}>Review project</button>
              : <button className="quiet" onClick={() => focusPosition(r)}>View application</button>}
          </div>)}
        {matches.length > limit && <button className="quiet" onClick={() => show(limit+8)}>Show more</button>}
      </section>
      <section className="roleShelf">
        <span className="workLabel">Hiring activity</span>
        <h2>Positions · {data.jobs.length}</h2>
        {data.jobs.length===0 && <p>Your positions will appear here.</p>}
        {data.jobs.map(j=>{
          const rows=data.reviews.filter(r=>r.job===j._id);
          const shared=rows.filter(r=>r.status==='shared').length;
          return <button className="roleLink" key={j._id} aria-pressed={job?._id===j._id} onClick={()=>{
            setSelection(j._id);search('');filter('all');
            requestAnimationFrame(()=>document.getElementById('position-detail')?.focus());
          }}>
            <span>{j.title}<ChevronRight size={16}/></span>
            <small>{shared} shared · {rows.length} total</small>
            <progress max={rows.length||1} value={shared} aria-label="Shared projects"/>
          </button>
        })}
      </section>
    </div>
    <section id="position-detail" tabIndex={-1}><span className="workLabel">Position details</span>
      <h2>{job?.title || 'Add your first position'}</h2>
      <details id="position-form" open={!job}><summary>Create a position</summary>
        <form onSubmit={submit(form => post('jobs',form,created => {setSelection(created._id);search('');filter('all');}))}>
          <label>Position title<input required name="title" maxLength="100"/></label>
          <label>Job description<textarea required minLength="15" maxLength="12000" name="description" rows="5" placeholder="Include required and preferred skills"/></label>
          <button>Create position</button>
        </form>
      </details>
      {job && <>
        <label>Current position<select value={job._id} onChange={e => { setSelection(e.target.value); search(''); filter('all'); }}>{data.jobs.map(j => <option key={j._id} value={j._id}>{j.title}</option>)}</select></label>
        <details><summary>Job description</summary>{job.description}</details>
        {job.skills.map(s => <span className="tag" key={s.name}>{s.name} · {s.priority}</span>)}
        {!job.skills.length && <p>No recognized requirements. Review the description manually.</p>}
        <form onSubmit={submit(form => post('invite',{...form,job:job._id}))}>
          <label>Candidate account email<input required type="email" name="email"/></label>
          <button>Send in-app invitation</button>
        </form>
      </>}
    </section>
    {job && <section id="position-applications" tabIndex={-1}><h2>Applications · {reviews.length}</h2>
      <p>Compare evidence for this position. A match shows a sampled code pattern. Unknown means no matching reference was shared.</p>
      <div className="app-filters">
        <label>Find an applicant<input type="search" placeholder="Email or repository" value={query} onChange={e=>search(e.target.value)}/></label>
        <label>Consent<select aria-label="Consent" value={status} onChange={e=>filter(e.target.value)}>
          <option value="all">All stages</option><option value="shared">Shared</option><option value="invited">Invited</option>
          <option value="declined">Declined</option><option value="withdrawn">Withdrawn</option>
        </select></label>
        <label>Sort by<select aria-label="Sort by" value={order} onChange={e=>sort(e.target.value)}>
          <option value="activity">Recent activity</option><option value="email">Email A–Z</option><option value="expires">Expiry date</option>
        </select></label>
      </div>
      {!visible.length && <p>{reviews.length ? 'No matching applicants.' : 'Invite a candidate above to start a review.'}</p>}
      {compared.length > 1 && <div className="matrix" tabIndex="0" role="region" aria-label="Evidence comparison">
        <table><caption>Evidence from opened reports</caption><thead><tr><th scope="col">Applicant</th>{job.skills.map(s=><th scope="col" key={s.name}>{s.name}</th>)}</tr></thead>
        <tbody>{compared.map(r=><tr key={r._id}><th scope="row">{r.email}</th>{job.skills.map(s=><td key={s.name}>{r.guide.rows.find(row=>row.name===s.name)?.found?'Matched':'Unknown'}</td>)}</tr>)}</tbody></table>
      </div>}
      {visible.map(r => <article className="app-row" key={r._id}>
        <div><h3>{r.email}</h3><p>{r.project?.repo || 'No project shared'}</p></div>
        <div><span className="tag" data-state={r.status}>{r.status}</span><p>Expires {date(r.expires)}</p></div>
        <div>{r.guide?.rows?.length ? <details><summary>{r.guide.rows.filter(row=>row.found).length}/{r.guide.rows.length} matched</summary>
          {r.guide.rows.map(row=><p key={row.name}>{row.name} · {row.found?'Matched':'Unknown'}</p>)}</details> : '—'}</div>
        {r.status === 'shared' && <div><button onClick={() => open(r._id)}>Open interview guide</button></div>}
      </article>)}
    </section>}
  </>;
}

export default function Hiring({mode,embedded=false}) {
  const Root = embedded ? 'div' : 'main';
  const [data,setData] = useState(null);
  const [dirty,setDirty] = useState(false);
  const [refreshFailed,setRefreshFailed] = useState(false);
  const [report,setReport] = useState(null);
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState('');
  async function load() {
    const {data: next} = await api.get(base+mode);
    setRefreshFailed(false);
    setData(next);
    if (mode === 'workspace') setReport(old => next.reviews.some(r => r._id === old?._id && r.status === 'shared') ? old : null);
  }
  useEffect(() => {
    const refresh = () => load().catch(() => { setRefreshFailed(true); });
    refresh();
    const timer = setInterval(refresh,20000);
    return () => clearInterval(timer);
  },[mode]);
  useEffect(()=>{
    if (!dirty) return;
    const warn = e=>{ e.preventDefault(); e.returnValue=''; };
    window.addEventListener('beforeunload',warn);
    return ()=>window.removeEventListener('beforeunload',warn);
  },[dirty]);
  useEffect(()=>{ if (!report) setDirty(false); },[report]);
  const leave = () => !dirty || window.confirm('Discard unsaved private notes?');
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
  const open = id => leave() && run(async () => {
    const response = await api.post(base+'review/'+id);
    setDirty(false);
    setReport(response.data);
    window.scrollTo(0,0);
  });
  async function logout() {
    if (!leave()) return;
    try { await api.post('/auth/logout'); } finally {
      localStorage.removeItem('user'); localStorage.removeItem('token');
      sessionStorage.removeItem('companyJob'); window.location.replace('/login');
    }
  }
  return <Root className={"hiring deskHiring "+mode} data-contained={embedded}><div className="wrap">
    {!embedded && <header>{report?<strong>Career Intelligence · Private interview</strong>:<Brand/>}<Theme/>
      <div>{report ? null : mode === 'candidate' ? <Link to="/dashboard">Dashboard</Link> : <Link to="/research">Research</Link>} <button className="quiet" onClick={logout}>Sign out</button></div>
    </header>}
    <h1 className={report?'sr-only':''}>{titles[mode]}</h1>
    {refreshFailed && <p role="alert">Connection lost. Refresh to verify access.
      <button onClick={()=>load().catch(()=>setRefreshFailed(true))}>Retry</button></p>}
    <p className="identity"><ShieldCheck size={18}/> {JSON.parse(localStorage.getItem('user') || '{}').email}</p>
    {!report && mode!=='candidate' && <nav className="deskJump" aria-label="Workspace sections">
      {(mode==='admin' ? [['requests','Requests'],['activity','Activity summary'],['history','Audit log']] :
        [['queue','Review queue'],['position-detail','Position details'],...(data?.jobs?.length?[['position-applications','Applicants']]:[])]).map(([id,label])=>
          <a key={id} href={'#'+id}>{label}</a>)}
    </nav>}
    <div role="status">{busy ? 'Working…' : message}</div>
    {data && mode === 'admin' && <div id="requests" className="metrics">
      {[
        ['Requests', data.accounts.length],
        ['Pending verification', data.accounts.filter(a => a.application.status === 'pending').length],
        ['Recruiters', data.accounts.filter(a => a.accessRole === 'recruiter').length],
      ].map(([label,n]) => <div key={label}><strong>{n}</strong>{label}</div>)}
    </div>}
    <fieldset disabled={busy}>
      {!data ? !refreshFailed && <p role="status">Loading workspace…</p> : mode === 'candidate' ? <Candidate data={data} post={post}/> :
        mode === 'admin' ? <Admin data={data} post={post}/> : <>
          <div hidden={Boolean(report)}><Workspace data={data} post={post} open={open}/></div>
          {report && <div hidden={refreshFailed}><Guide key={report._id} report={report} reviews={data.reviews} open={open} dirty={dirty} setDirty={setDirty}
            close={()=>{if (leave()) {setReport(null);setMessage('');}}}
            save={notes=>run(async ()=>{
              await api.put(base+'review/'+report._id,notes);
              setDirty(false); setMessage('Private report saved.');
            })}/></div>}
        </>}
    </fieldset>
  </div></Root>;
}
