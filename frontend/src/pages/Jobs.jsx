import { currentUser } from '../navigation';
import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Search,
  MapPin,
  ArrowUpRight,
  FileSpreadsheet,
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
  ArrowRight,
  BriefcaseBusiness,
} from 'lucide-react';
import { SiteHeader } from '../components/Frame';
import api from '../services/api/client';
import { importedJob, merge, searchJobs } from '../listings/jobs';
import './jobs.css';

const pageSize = 12;
function storageKey() {
  try {
    return 'ci:listings:' + (JSON.parse(localStorage.getItem('user'))?.id || 'guest');
  } catch {
    return 'ci:listings:guest';
  }
}
function readSaved() {
  try {
    return JSON.parse(sessionStorage.getItem(storageKey()) || '[]').map(importedJob);
  } catch {
    return [];
  }
}
function Importer({ save, close }) {
  const [manual, change] = useState(false);
  const [busy, load] = useState(false);
  const [message, notice] = useState('');
  const [review, preview] = useState(null);
  async function read(e) {
    const file = e.target.files[0];
    if (!file) return;
    e.target.value = '';
    load(true);
    notice('');
    preview(null);
    try {
      const { readWorkbook } = await import('../listings/workbook');
      preview(await readWorkbook(file));
    } catch (err) {
      notice(err.message || 'Cannot read file. Try CSV instead.');
    } finally {
      load(false);
    }
  }
  function add(e) {
    e.preventDefault();
    try {
      save([importedJob(Object.fromEntries(new FormData(e.currentTarget)))]);
    } catch (err) {
      notice(err.message);
    }
  }
  return (
    <section className="jobImport" aria-label="Import jobs">
      <div className="jobBar">
        <h2>Bring your own listings</h2>
        <button onClick={close}>Close</button>
      </div>
      <p>
        Search{' '}
        <a href="https://unstop.com/jobs" target="_blank" rel="noopener noreferrer">
          Unstop ↗
        </a>{' '}
        or{' '}
        <a href="https://www.tealhq.com/jobs" target="_blank" rel="noopener noreferrer">
          Teal ↗
        </a>{' '}
        directly. These boards don’t sync here. Export your Teal Job Tracker from its menu, or copy listings
        you’re allowed to use into the template.
      </p>
      <div className="jobBar jobTabs">
        {['Excel or CSV', 'Add one link'].map((name, i) => (
          <button
            key={name}
            aria-pressed={manual === !!i}
            onClick={() => {
              change(!!i);
              notice('');
            }}
          >
            {name}
          </button>
        ))}
      </div>
      {manual ? (
        <form onSubmit={add}>
          {['Title', 'Company', 'Location', 'URL', 'Source'].map((label) => (
            <label key={label}>
              {label}
              <input
                name={label.toLowerCase()}
                type={label === 'URL' ? 'url' : 'text'}
                required={['URL', 'Company', 'Title'].includes(label)}
                placeholder={label === 'URL' ? 'https://…' : label === 'Source' ? 'Optional' : ' '}
              />
            </label>
          ))}
          <label>
            Description
            <textarea name="description" placeholder="Optional job details or skills" maxLength={14000} />
          </label>
          <button className="jobPrimary">
            <Plus size={16} />
            Add job
          </button>
        </form>
      ) : (
        <>
          <p>
            Use <b>Title, Company and URL</b> on the first row. First visible sheet only, up to 1,000 jobs and
            3 MB.{' '}
            <a href="/jobs-template.xlsx" download>
              Download Excel template
            </a>
          </p>
          <input
            aria-label="Choose Excel or CSV"
            type="file"
            accept=".xlsx,.csv"
            onChange={read}
            disabled={busy}
          />
          {busy && <p role="status">Reading file…</p>}
          {review && (
            <div>
              <p role="status">
                {review.valid.length} valid · {review.errors.length} skipped
              </p>
              {review.valid.slice(0, 3).map((job, i) => (
                <p key={i}>
                  {job.title} · {job.company} · {new URL(job.url).hostname}
                </p>
              ))}
              {review.errors.length > 0 && (
                <details>
                  <summary>Review skipped rows</summary>
                  {review.errors.map((error, i) => (
                    <p key={i}>{error}</p>
                  ))}
                </details>
              )}
              {!!review.valid.length && (
                <button className="jobPrimary" onClick={() => save(review.valid)}>
                  Import valid jobs
                </button>
              )}
            </div>
          )}
        </>
      )}
      {message && <p role="alert">{message}</p>}
      <small>
        Stored in this tab only. The file stays on your device. Only send public information to Research.
      </small>
    </section>
  );
}
const defaults = { q: '', where: '', source: '', only: false };
export default function Jobs({embedded=false}) {
  const Content = embedded ? 'div' : 'main';
  const [density,setDensity] = useState('Detailed');
  const [feed, setFeed] = useState(null);
  const [refresh, retry] = useState(0);
  // History state keeps search terms out of URLs and restores the list on Back.
  const navigate = useNavigate();
  const { state } = useLocation();
  const [filters, filter] = useState(state?.filters || defaults);
  const [page, go] = useState(state?.page || 0);
  function remember(filters, page) {
    navigate('/jobs', { replace: true, state: { filters, page }, preventScrollReset: true });
  }
  const [saved, setSaved] = useState(readSaved);
  const [importing, toggle] = useState(false);
  const [message, notice] = useState('');
  const signed = currentUser();
  const candidate = signed?.accessRole === 'candidate';
  const [tracked, setTracked] = useState([]);
  const [saving, setSaving] = useState('');
  const [saveError, setSaveError] = useState(null);
  useEffect(() => {
    if (!candidate) return;
    const controller = new AbortController();
    api.get('/users/me/tracker', { signal: controller.signal })
      .then(({data}) => { if (!controller.signal.aborted) setTracked(data); })
      .catch(() => { if (!controller.signal.aborted) notice('Saved jobs unavailable. You can still browse.'); });
    return () => controller.abort();
  }, [candidate]);
  async function saveJob({title, company, location, url, researchUrl}) {
    setSaveError(null);
    setSaving(url);
    try {
      const { data } = await api.post('/users/me/tracker', { title, company, location: location || '', url, researchUrl });
      setTracked(data);
    } catch (error) {
      setSaveError({url, message: error.response?.data?.message || 'Save failed. Try again.'});
    } finally { setSaving(''); }
  }
  const update = (next) => {
    filter({ ...filters, ...next });
    go(0);
    remember({ ...filters, ...next }, 0);
  };
  useEffect(() => {
    const controller = new AbortController();
    setFeed(null);
    api
      .get('/intelligence/listings', { signal: controller.signal, timeout: 18000 })
      .then(({ data }) => {
        if (!controller.signal.aborted) setFeed(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFeed({ jobs: [], sources: [] });
      });
    return () => controller.abort();
  }, [refresh]);
  const all = useMemo(() => merge(saved, feed?.jobs || []), [saved, feed]);
  const matches = useMemo(() => searchJobs(all, filters), [all, filters]);
  const sources = [...new Set(all.map((j) => j.source))].sort();
  const failed = feed?.sources.filter((s) => !s.available) || [];
  const available = feed?.sources.filter((s) => s.available) || [];
  const last = Math.max(0, Math.ceil(matches.length / pageSize) - 1);
  const current = Math.min(page, last);
  function store(next) {
    try {
      sessionStorage.setItem(storageKey(), JSON.stringify(next));
      setSaved(next);
      return true;
    } catch {
      notice('Tab storage is full or disabled. Try fewer jobs or shorter descriptions.');
      return false;
    }
  }
  function add(rows) {
    const next = merge(saved, rows);
    if (!store(next)) return;
    const added = next.length - saved.length;
    notice(added + ' added · ' + (rows.length - added) + ' duplicate links skipped');
    toggle(false);
    update({ ...defaults, only: true });
  }
  function turn(next) {
    go(next);
    remember(filters, next);
    document.getElementById('resultsStart').scrollIntoView();
  }
  return (
    <div className="jobSearch" data-contained={embedded}>
      {!embedded && <SiteHeader/>}
      <Content className="jobWrap jobContent">
        <div className="jobHero">
          <div className="jobBar">
            <div>
              <span className="jobKicker">
                <BriefcaseBusiness size={16} /> JOB SEARCH
              </span>
              <h1>Find your next role</h1>
            </div>
            <button
              className="jobLight"
              aria-expanded={importing}
              onClick={() => {
                toggle(!importing);
                notice('');
              }}
            >
              <FileSpreadsheet size={17} />
              Import jobs
            </button>
          </div>
          <div role="search" className="jobInputs">
            <label>
              <Search />
              <input
                type="search"
                aria-label="Keywords"
                placeholder="Job title, company or keyword"
                value={filters.q}
                onChange={(e) => update({ q: e.target.value })}
              />
            </label>
            <label>
              <MapPin />
              <input
                type="search"
                aria-label="Location"
                placeholder="City, country or remote"
                value={filters.where}
                onChange={(e) => update({ where: e.target.value })}
              />
            </label>
            <select
              aria-label="Source"
              value={filters.source}
              onChange={(e) => update({ source: e.target.value })}
            >
              <option value="">All sources</option>
              {sources.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>
          <small>
            Search updates as you type. Live boards cover selected employers. Import from Unstop or Teal to
            include those listings.
          </small>
        </div>
        {importing && <Importer save={add} close={() => toggle(false)} />}
        {message && <p role="status">{message}</p>}
        <div className="jobBar jobTools" id="resultsStart">
          <div className="jobBar jobTabs">
            <button aria-pressed={!filters.only} onClick={() => update({ only: false })}>
              All jobs
            </button>
            <button aria-pressed={filters.only} onClick={() => update({ only: true })}>
              Imported ({saved.length})
            </button>
          </div>
          <div className="displayMode" role="group" aria-label="Listing view">
            {['Detailed','Compact'].map(label=><button key={label} aria-pressed={density===label} onClick={()=>setDensity(label)}>{label}</button>)}
          </div>
          {candidate && <Link to="/dashboard/tracker">Applications ({tracked.length})</Link>}
          <button onClick={() => update(defaults)}>Reset filters</button>
        </div>
        {!feed && !filters.only && <p role="status">Checking employer boards…</p>}
        {feed && (!available.length || failed.length > 0) && (
          <p role="status">
            {available.length
              ? 'Could not refresh ' + failed.map((s) => s.company).join(', ') + '.'
              : 'Live boards are unavailable. You can still import jobs.'}{' '}
            <button onClick={() => retry(refresh + 1)}>Retry</button>
          </p>
        )}
        <div className="jobBar jobInfo">
          <h2 aria-live="polite">
            {matches.length.toLocaleString()} {matches.length === 1 ? 'result' : 'results'}
          </h2>
          {available.length > 0 && (
            <details>
              <summary>{available.length} employer boards · 15 min cache</summary>
              {available.map((s) => (
                <p key={s.company}>
                  {s.company} · {s.source} · {s.count} · checked {new Date(s.checked).toLocaleTimeString()}
                </p>
              ))}
            </details>
          )}
        </div>
        {!matches.length && (feed || filters.only) && (
          <p>
            {filters.only && !saved.length
              ? 'Use Import jobs to add your first listing.'
              : 'No matches. Try fewer keywords or another location.'}
          </p>
        )}
        <div className="jobResults" data-density={density}>
          {matches.slice(current * pageSize, (current + 1) * pageSize).map((job) => {
            const draft =
              job.researchUrl ||
              [
                'Company: ' + job.company,
                'Role: ' + job.title,
                job.location && 'Location: ' + job.location,
                job.description,
              ]
                .filter(Boolean)
                .join('\n');
            return (
              <article key={job.url}>
                <div className="jobLogo" aria-hidden="true">
                  {job.company.slice(0, 1).toUpperCase()}
                </div>
                <div className="jobText">
                  <span>
                    {job.company} · {job.source}
                    {job.imported ? ' · Imported' : ''}
                  </span>
                  <h3>{job.title}</h3>
                  <p>
                    {[job.location, job.mode, job.type, job.department].filter(Boolean).join(' · ') ||
                      'See listing for details'}
                  </p>
                  {job.description && (
                    <details>
                      <summary>Job description</summary>
                      <p>{job.description}</p>
                    </details>
                  )}
                  {job.imported && <small>{new URL(job.url).hostname}</small>}
                </div>
                <div className="jobLinks">
                  <a className="jobPrimary" href={job.url} target="_blank" rel="noopener noreferrer">
                    Original listing <ArrowUpRight size={15} />
                  </a>
                  <Link to="/research" state={{ listing: draft }}>
                    Research <ArrowRight size={14} />
                  </Link>
                  {candidate && (tracked.some(item => item.url === job.url)
                    ? <Link to="/dashboard/tracker">Saved ✓</Link>
                    : <button disabled={Boolean(saving)} onClick={() => saveJob(job)}>
                        {saving === job.url ? 'Saving…' : 'Save job'}
                      </button>)}
                  {saveError?.url === job.url && <span role="alert">{saveError.message}</span>}
                  {job.imported && (
                    <button
                      aria-label={'Remove ' + job.title}
                      title="Remove import"
                      onClick={() => {
                        if (store(saved.filter((s) => s.url !== job.url))) {
                          notice('Import removed');
                          update({ source: '' });
                        }
                      }}
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
        {last > 0 && (
          <nav className="jobBar jobPages" aria-label="Results pages">
            <button disabled={!current} onClick={() => turn(current - 1)}>
              <ChevronLeft />
              Previous
            </button>
            <span>
              {current + 1} / {last + 1}
            </span>
            <button disabled={current === last} onClick={() => turn(current + 1)}>
              Next
              <ChevronRight />
            </button>
          </nav>
        )}
      </Content>
    </div>
  );
}
