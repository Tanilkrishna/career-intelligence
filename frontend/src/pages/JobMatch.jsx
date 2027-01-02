import { Practice } from './Company';
import { readDraft } from '../jobDraft';
import { useState, useEffect } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { Code2, FileText, GraduationCap, ArrowRight, CheckCircle2, CircleDashed } from 'lucide-react';
import api from '../services/api/client';

const example = 'Required skills\nReact, Node.js, TypeScript\nPreferred skills\nMongoDB, Docker';
const shell = 'studySurface rounded-2xl border border-white/10 bg-gray-900 p-5 md:p-6';

function Evidence({ row, toggle, busy }) {
  const Icon = row.supported ? CheckCircle2 : CircleDashed;
  return <li className="space-y-2 border-t border-white/10 py-4">
    <div className="flex flex-wrap items-center gap-2">
      <Icon size={18} className={row.supported ? 'text-teal-300' : 'text-amber-300'} />
      <strong>{row.name}</strong>
      <span className="ml-auto text-xs text-gray-300">{row.status}</span>
    </div>
    <div className="flex flex-wrap gap-2 text-xs text-gray-300">
      <span>Resume · {row.mentioned === null ? 'Unknown' : row.mentioned ? 'Mentioned' : 'Missing'}</span>
      <span>GitHub · {row.scanStatus}{row.code && ' · ' + row.github + '/100'}</span>
      {row.assessed && <Link className="underline" to="/dashboard/readiness">Assessment · {row.assessed}</Link>}
      <span>Quiz · {row.quiz === null ? 'Unknown' : row.quiz + '%'}</span>
    </div>
    {row.files.map(({url, repo, file, line, pattern, sha}, i) =>
      <a className="block text-sm text-teal-300 underline break-all" key={i} href={url}
        target="_blank" rel="noopener noreferrer" title={sha ? 'Sampled blob ' + sha : 'Live source'}>
        {repo}/{file} · line {line} · {pattern}
      </a>)}
    {(row.code || row.excluded) && <button type="button" className="text-xs text-amber-200 underline" disabled={busy}
      onClick={() => toggle(row.name)}>{row.excluded ? 'Restore' : 'Exclude'} {row.name} code for this comparison</button>}
    <p className="text-sm text-indigo-200">{row.action}</p>
  </li>;
}

function Results({ report, toggle, busy }) {
  const { rows, covered } = report;
  if (!rows.length) return <div className={shell}>No supported skills detected. Try pasting the technical requirements, including tool and language names.</div>;
  return <div className={shell}>
    <div className="flex flex-wrap justify-between items-baseline gap-2">
      <h2 className="font-semibold text-lg">Evidence coverage</h2>
      <strong className="text-teal-300 text-2xl">{covered} of {rows.length} skills</strong>
    </div>
    <p className="text-sm text-gray-300 mt-3">{rows.filter(r => r.code).length} with code · {rows.filter(r => !r.scannable).length} outside scanner coverage</p>
    <p className="text-sm text-gray-300 my-2">Only recognized terms appear. Links open the current file, which may have changed. Exclude work you did not author to update this plan.</p>
    <div className="h-2 bg-gray-700 rounded-full my-3" role="progressbar" aria-label="Recognized skills supported" aria-valuenow={covered} aria-valuemax={rows.length}>
      <div className="h-full rounded-full bg-teal-400" style={{width: 100 * covered / rows.length + '%'}} />
    </div>
    <p className="text-sm text-gray-300">A code pattern or two correct practice answers count toward coverage. A conflicting quiz result leaves the skill open. Coverage does not establish proficiency or authorship.</p>
    {['Required', 'Preferred', 'Unspecified'].map(priority => {
      const group = rows.filter(r => r.priority === priority);
      return group.length > 0 && <section key={priority}>
        <h3 className="text-xs tracking-widest uppercase text-gray-400 mt-6 mb-2">{priority}</h3>
        <ul>{group.map(row => <Evidence key={row.name} row={row} toggle={toggle} busy={busy} />)}</ul>
      </section>;
    })}
    {report.preparation && <Practice data={report.preparation} />}
    <section className="my-5 rounded-xl bg-indigo-950/40 p-4">
      <h3 className="font-semibold mb-3">Your seven-day plan</h3>
      <ol className="space-y-3">
        {report.plan.map(item => <li key={item.day} className="text-sm">
          <span className="block text-xs text-teal-300">Day {item.day} · {item.minutes} min</span>
          {item.task}
        </li>)}
      </ol>
    </section>
    <Link className="inline-flex gap-2 items-center text-teal-300" to="/dashboard/assessments">
      Review resume or take a quiz <ArrowRight size={16} />
    </Link>
  </div>;
}

export default function JobMatch() {
  const { activeJob, setActiveJob } = useOutletContext();
  const [draft, setDraft] = useState(() => readDraft() || activeJob);
  const [text, setText] = useState(draft?.text || '');
  useEffect(() => {
    sessionStorage.removeItem('companyJob');
    setActiveJob(draft);
  }, [draft, setActiveJob]);
  const [report, setReport] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [excluded, setExcluded] = useState([]);
  function toggle(name) {
    compare(excluded.includes(name) ? excluded.filter(n => n !== name) : [...excluded, name]);
  }
  function edit(value) {
    setExcluded([]);
    setText(value);
    setDraft(null);
    setReport(null);
    setError('');
  }
  async function submit(event) {
    event.preventDefault();
    compare(excluded);
  }
  async function compare(excludeCode) {
    setBusy(true);
    setError('');
    try {
      const response = await api.post('/skills/assessments/match', { text, excludeCode, companyContext: draft && {company: draft.company, role: draft.role || ''} });
      setExcluded(excludeCode);
      setReport(response.data);
    } catch {
      setError('Could not compare this job. Please try again.');
    } finally { setBusy(false); }
  }
  return <div className="grid lg:grid-cols-2 gap-6 items-start text-white">
    <form onSubmit={submit} className={shell}>
      <Link to="/research" className="text-teal-300 text-sm underline">Research a company</Link>
      {draft && <p className="mt-3 text-teal-200">{draft.company} · {draft.role}</p>}
      <h1 className="text-2xl font-semibold">Compare a job posting</h1>
      <p className="text-gray-300 text-sm mt-2">Paste the skills section. We look for common developer tools and languages. Check the detected priorities against the original posting.</p>
      <div className="flex justify-between my-4 text-sm">
        <label htmlFor="posting">Job description</label>
        {!text && <button type="button" onClick={() => edit(example)} className="text-indigo-300">Use example</button>}
      </div>
      <textarea id="posting" value={text} onChange={e => edit(e.target.value)} readOnly={busy}
        maxLength={15000} rows={10} placeholder={example} className="bg-gray-950 rounded-xl border border-gray-700 text-sm w-full p-4" />
      <div className="inputMeter">
        <span>{text.trim()?text.trim().split(/\s+/).length:0} words</span>
        <span>{text.length.toLocaleString()} / 15,000 characters</span>
      </div>
      <p className="text-xs my-3 text-gray-400">The server discards the description after comparison. {draft && 'This dashboard keeps your research draft in memory until you clear it, edit it, reload or leave the dashboard.'}</p>
      {draft && <div className="flex flex-wrap gap-4 mb-4 text-sm text-teal-300 underline">
        <Link to="/dashboard/assessments">Review resume</Link>
        <Link to="/dashboard">Scan GitHub</Link>
        <button type="button" disabled={busy} onClick={() => edit('')}>Clear posting</button>
      </div>}
      <button className="w-full rounded-lg bg-indigo-600 py-3 font-semibold hover:bg-indigo-500 disabled:opacity-50"
        disabled={busy || text.trim().length < 3}>{busy ? 'Comparing…' : 'Compare skills'}</button>
      {error && <p role="alert" className="mt-3 text-amber-300">{error}</p>}
    </form>
    <div aria-live="polite">{report ? <Results report={report} toggle={toggle} busy={busy} /> :
      <div className={shell}>
        <h2 className="font-semibold">What counts as evidence?</h2>
        <div className="evidencePath">
          <Link to="/dashboard"><Code2/><span><strong>Project evidence</strong>Scan a repository for code examples.</span></Link>
          <Link to="/dashboard/assessments"><GraduationCap/><span><strong>Skill checks</strong>Test your knowledge with a short quiz.</span></Link>
          <Link to="/dashboard/assessments"><FileText/><span><strong>Résumé keywords</strong>Review which skills you mention.</span></Link>
        </div>
        <p>Unknown means we have no data for that skill.</p>
        <p className="text-sm text-gray-300 mt-3">If you reviewed your resume before job matching was added, submit it again to enable keyword matching.</p>
      </div>}
    </div>
  </div>;
}
