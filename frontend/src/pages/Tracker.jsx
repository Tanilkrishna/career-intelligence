import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Bookmark, CalendarDays, Search, Trash2 } from 'lucide-react';
import api from '../services/api/client';
import './workspace.css';

const stages = ['Saved', 'Applied', 'Interview', 'Offer', 'Closed'];
const endpoint = '/users/me/tracker';
const today = () => new Date().toLocaleDateString('sv-SE');
const due = job => job.stage !== 'Closed' && job.followUp && job.followUp <= today();

export default function Tracker() {
  const [items, setItems] = useState(null);
  const [board, setBoard] = useState(false);
  const [dueOnly, setDueOnly] = useState(false);
  const [query, search] = useState('');
  const [filter, select] = useState('All');
  const [message, notify] = useState('');
  const [busy, setBusy] = useState(false);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    api.get(endpoint, { signal: controller.signal }).then(({ data }) => {
      if (!controller.signal.aborted) setItems(data);
    }).catch(() => {
      if (!controller.signal.aborted) notify('Could not load your applications. Refresh to try again.');
    });
    return () => controller.abort();
  }, [attempt]);

  async function change(job, fields) {
    if (!fields && !window.confirm('Remove ' + job.title + ' from your tracker?')) return;
    setBusy(true);
    notify('');
    try {
      const path = endpoint + '/' + job.id;
      const result = fields
        ? await api.patch(path, { stage: job.stage, followUp: job.followUp, ...fields })
        : await api.delete(path);
      setItems(result.data);
      notify(fields ? job.title + ' updated.' : 'Job removed.');
    } catch (error) {
      notify(error.response?.data?.message || 'Could not save. Check your connection and retry.');
    } finally {
      setBusy(false);
    }
  }
  const jobs = items || [];
  const term = query.trim().toLowerCase();
  const visible = jobs.filter(job => (!dueOnly || due(job)) && (filter === 'All' || job.stage === filter)
    && [job.company, job.title, job.location].some(field => field?.toLowerCase().includes(term)))
    .sort((a,b) => (a.followUp || '9999').localeCompare(b.followUp || '9999'));
  const count = jobs.filter(due).length;
  return <section className="trackerV2">
    <div className="workHero">
      <div><span className="workLabel"><Bookmark size={17}/> Private workspace</span>
        <h1>Application tracker</h1>
        <p>{count ? count + (count === 1 ? ' follow-up is due.' : ' follow-ups are due.') : 'Keep your shortlist, application stages and next steps together.'}</p>
      </div>
      <Link to="/jobs"><Search size={17}/> Find jobs</Link>
    </div>
    <div className="workStats" role="group" aria-label="Application stages">
      {['All', ...stages].map(stage => <button key={stage} aria-pressed={filter === stage} onClick={() => select(stage)}>
        {stage}<strong>{items ? (stage === 'All' ? jobs : jobs.filter(j => j.stage === stage)).length : '–'}</strong>
      </button>)}
    </div>
    <div className="workLine"><h2>{filter === 'All' ? 'All applications' : filter}</h2>
      <div className="railSwitch">
        <button aria-pressed={dueOnly} onClick={()=>setDueOnly(v=>!v)}>Due ({count})</button>
        <button aria-pressed={!board} onClick={()=>setBoard(false)}>List</button>
        <button aria-pressed={board} onClick={()=>{setBoard(true);select('All')}}>Board</button>
      </div>
      <label className="trackSearch"><Search size={16}/><input type="search" aria-label="Search applications" placeholder="Role, company or location" value={query} onChange={e=>search(e.target.value)}/></label>
      <button disabled={busy} onClick={() => {notify(''); retry(attempt + 1);}}>Refresh</button></div>
    <p role="status">{message || (!items ? 'Loading your jobs…' : '')}</p>
    {items && !visible.length && <div className="workEmpty">
      <h3>{jobs.length && (term || dueOnly) ? 'No matching applications' : jobs.length ? 'No jobs at this stage' : 'Save your first job'}</h3>
      {jobs.length ? <button onClick={() => {select('All'); search(''); setDueOnly(false);}}>View all applications</button> :
        <p>Choose <b>Save job</b> on a <Link to="/jobs">job listing</Link>. Saving a job does not submit an application.</p>}
    </div>}
    <div className={board?'jobBoard':''}>
    {(board ? stages.filter(s=>filter==='All'||filter===s) : ['All']).map(column=>{
      const rows = visible.filter(j=>column==='All'||column===j.stage);
      return <div key={column} className="jobColumn">
      {board && <h3>{column} · {rows.length}</h3>}
      {rows.map(job => <article className="trackJob" key={job.id}>
      <div><small>{job.company} {job.location && ' · ' + job.location}</small><h3>{job.title}</h3>
        <div className="trackLinks">
          <a href={job.url} rel="noopener noreferrer" target="_blank">Listing <ArrowUpRight size={14}/></a>
          <Link to="/research" state={{listing: job.researchUrl || ['Company: ' + job.company, 'Role: ' + job.title, job.location && 'Location: ' + job.location].filter(Boolean).join('\n')}}>Research</Link>
          <button aria-label={'Remove ' + job.title} disabled={busy} onClick={() => change(job,null)}><Trash2 size={16}/></button>
        </div>
      </div>
      <label>Stage<select disabled={busy} value={job.stage} onChange={e => change(job,{stage:e.target.value})}>
        {stages.map(stage => <option key={stage}>{stage}</option>)}
      </select></label>
      <label><span><CalendarDays size={15}/> {due(job) ? 'Follow-up due' : 'Follow up'}</span>
        <input type="date" disabled={busy} value={job.followUp} onChange={e => change(job,{followUp:e.target.value})}/>
      </label>
    </article>)}
      </div>
    })}
    </div>
    <p className="trackNote">Dates are reminders in this workspace only. Recruiters cannot see this list. <Link to="/privacy">Privacy details</Link></p>
  </section>;
}
