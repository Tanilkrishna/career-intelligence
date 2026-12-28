import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Search, LoaderCircle } from 'lucide-react';
import api from '../services/api/client';

const sample = `Company: Microsoft
Role: Software Engineer Intern
Location: Bengaluru, India
Responsibilities
Build accessible dashboards for cloud services. Collaborate with designers and test failure states.
Required skills
React, TypeScript, REST APIs
Preferred skills
Azure, SQL`;
const box = 'bg-slate-900 border border-slate-700 rounded-2xl p-5 sm:p-7 min-w-0';
const field = 'block mt-2 rounded-xl w-full bg-slate-950 border border-slate-600 px-4 py-3 text-base text-white focus:outline-teal-300';
const primary = 'inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 bg-teal-300 text-slate-950 font-semibold hover:bg-teal-200 disabled:opacity-50';
const eyebrow = 'uppercase text-xs font-semibold tracking-widest text-teal-300';
const date = value => value && Number.isFinite(Date.parse(value)) ? new Date(value).toISOString().slice(0,10) : 'Date unavailable';

export function Practice({ data }) {
  return <section className={box}>
    <p className={eyebrow}>Suggested practice · Inferred</p>
    <h3 className="text-xl font-semibold my-2">{data.title}</h3>
    <p className="text-slate-200">{data.task} {data.test}</p>
    <p className="text-sm mt-3 text-teal-200">{data.skills.join(' · ')}</p>
    <h4 className="font-semibold mt-5">Résumé preparation</h4>
    <p className="mt-2 text-sm text-slate-300">{data.resumePrompt}</p>
    <h4 className="font-semibold mt-5">Interview practice</h4>
    <ul className="mt-2 list-disc pl-5 text-sm text-slate-300 space-y-2">
      {data.questions.map(q => <li key={q}>{q}</li>)}
    </ul>
    <p className="mt-5 text-xs text-slate-400">{data.method} · Practice prompts are suggestions, not reported interview questions.</p>
  </section>;
}

function Sources({ heading, source, records = source?.records }) {
  return <section className={box}>
    <h3 className="font-semibold text-lg">{heading}</h3>
    {source?.checked && <p className="text-xs text-slate-400 mt-1">Checked {date(source.checked)}</p>}
    {!records?.length && <p className="text-sm text-slate-400 mt-3">{source?.state === 'unavailable'
      ? 'Source unavailable. Try again later.' : 'No matching evidence retrieved.'}</p>}
    {records?.map((item, index) => <article key={index} className="mt-4 border-t border-slate-700 pt-4">
      <p className="text-xs text-amber-200 mb-1">{item.confidence}</p>
      {item.name && <h4 className="font-semibold mb-1">{item.name}</h4>}
      <p className="text-sm text-slate-200 leading-relaxed">{item.text}</p>
      {item.technologies?.length > 0 && <p className="text-sm mt-2">{item.technologies.join(' · ')}</p>}
      <a href={item.url} target="_blank" rel="noopener noreferrer" className="inline-flex gap-1 items-center text-teal-300 mt-2 text-xs underline">
        {item.source} · {date(item.date)} <ArrowUpRight size={13} />
      </a>
    </article>)}
  </section>;
}

function Brief({ data, job, reset }) {
  const navigate = useNavigate();
  const { company, role, location, posting, preparation, sources } = data;
  const signedIn = !!localStorage.getItem('token');
  const news = type => sources.news?.records.filter(r => r.category === type);
  function continueToMatch() {
    sessionStorage.setItem('companyJob', JSON.stringify({ company, role, text: job.text, expires: Date.now() + 1800000 }));
    navigate(signedIn ? '/dashboard/gaps' : '/register');
  }
  return <div className="space-y-5 [overflow-wrap:anywhere]">
    <div className="flex items-center justify-between gap-2">
      <p className={eyebrow}>Company brief</p>
      <button onClick={reset} className="text-sm underline text-slate-300">Edit research</button>
    </div>
    <h1 className="text-4xl font-bold tracking-tight">{company}</h1>
    <p className="text-slate-300">{[role, location].filter(Boolean).join(' · ')}</p>
    <section className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
      <div className={box}>
        <p className={eyebrow}>Confirmed in the supplied posting</p>
        <h2 className="my-3 text-2xl font-semibold">Role requirements</h2>
        {job.url ? <a href={job.url} target="_blank" rel="noreferrer" className="text-sm text-teal-300 underline">Original listing · {date(job.date)}</a>
          : <p className="text-sm text-slate-400">{job.example ? 'Illustrative example only. This is not a live vacancy.' : 'Source · Pasted text. Verify the original listing.'}</p>}
        {['Required','Preferred','Unspecified'].map(priority => {
          const skills = posting.skills.filter(s => s.priority === priority);
          return skills.length > 0 && <div key={priority} className="mt-5">
            <h3 className="text-sm font-medium mb-2">{priority === 'Unspecified' ? 'Mentioned without priority' : priority}</h3>
            <div className="flex flex-wrap gap-2">{skills.map(s => <span key={s.name} title={s.quote}
              className="rounded-md bg-slate-800 border border-slate-600 px-3 py-1 text-sm">{s.name}</span>)}</div>
          </div>;
        })}
        {!posting.skills.length && <p className="mt-4">No recognized technical skills. Review the original wording.</p>}
        {[['Responsibilities','responsibilities'],['Experience and other criteria','expectations'],['Compensation','pay'],['Hiring process','hiring']].map(([label,key]) =>
          <div className="mt-4" key={key}><h3 className="font-semibold">{label}</h3>
            {posting[key].length ? posting[key].map((line,i) => <p key={i} className="mt-1 text-sm text-slate-300">{line}</p>)
              : <p className="text-sm text-slate-400">No explicit detail detected.</p>}</div>)}
        <details className="mt-5 text-sm"><summary className="text-teal-200 cursor-pointer">Check posting text</summary><p className="mt-3 whitespace-pre-wrap">{job.text}</p></details>
      </div>
      <div className="space-y-5">
        <section className="rounded-2xl border border-teal-700 bg-teal-950/50 p-6">
          <h2 className="font-semibold text-lg">What can you demonstrate?</h2>
          <p className="my-3 text-sm text-slate-300">Compare only the posting against your résumé, quiz results and any GitHub evidence. Research never adds requirements.</p>
          <button className={primary} onClick={continueToMatch}>{signedIn ? 'Compare my evidence' : 'Create account to compare'} <ArrowRight size={16} /></button>
          <p className="mt-3 text-xs text-slate-400">Continuing keeps a draft in this tab for transfer to Job Match. It expires after 30 minutes.</p>
        </section>
        <Practice data={preparation} />
      </div>
    </section>
    {Object.keys(sources).length > 0 && <>
      <section className="pt-4">
        <p className={eyebrow}>Observed · Public sources</p>
        <h2 className="mt-2 text-2xl font-semibold">Company record</h2>
        <p className="mt-2 text-sm text-slate-300">Check employer identity, dates and location before relying on a result. Headlines and organization name matches can refer to other employers. Missing evidence does not rule out risks.</p>
        {data.careersUrl && <a className="mt-3 text-teal-300 inline-flex items-center gap-1 underline" href={data.careersUrl} target="_blank" rel="noreferrer">Official careers site <ArrowUpRight size={14} /></a>}
      </section>
      <div className="grid gap-5 md:grid-cols-2 items-start">
        <div className="space-y-5">
          <Sources heading="Business and products" source={sources.overview} />
          <Sources heading="Public projects and technology" source={sources.projects} records={preparation.projects} />
          <Sources heading="Reported developments" source={sources.news} records={news('news')} />
          {sources.openings && <Sources heading="Other public openings" source={sources.openings}/>}
        </div>
        <div className="space-y-5">
          <Sources heading="Annual financial record" source={sources.financials} />
          <Sources heading="Reported hiring activity" source={sources.news} records={news('hiring')} />
          <Sources heading="Potential risks to investigate" source={sources.news} records={news('risk')} />
          <section className={box}>
            <h3 className="font-semibold text-lg">Workplace and hiring research</h3>
            <p className="text-sm text-slate-300 mt-2">{data.searchEnabled ? 'Third-party reports may vary by location and team.' : 'Based on recent headlines. Extended search for employee reviews and role-specific compensation is off.'}</p>
            {Object.entries({interviews:'Interview reports',workplace:'Employee perspectives',compensation:'Compensation reports',engineering:'Engineering culture',careers:'Career paths'}).map(([key,label]) =>
              <details key={key} className="mt-4 border-t border-slate-700 pt-3">
                <summary className="cursor-pointer text-sm">{label} · {sources[key]?.records.length || 0} sources</summary>
                <Sources heading={label} source={sources[key]} />
              </details>)}
          </section>
        </div>
      </div>
    </>}
    {!!preparation.plan.length && <section className={box}>
      <h2 className="font-semibold text-xl">Seven-day preparation plan</h2>
      <ol className="space-y-3 mt-4 text-sm">{preparation.plan.map(p => <li key={p.day}><strong className="text-teal-300">Day {p.day} · {p.minutes} min</strong> {p.task}</li>)}</ol>
    </section>}
  </div>;
}

export default function Company() {
  const [input,setInput] = useState('');
  const [job,setJob] = useState(null);
  const [choices,setChoices] = useState(null);
  const [data,setData] = useState(null);
  const [busy,setBusy] = useState('');
  const [error,setError] = useState('');
  const signedIn = !!localStorage.getItem('token');
  async function run(action, body, label, apply) {
    setBusy(label);
    setError('');
    try {
      const result = await api.post('/intelligence/' + action, body, { timeout: 45000 });
      apply(result.data);
    } catch (e) {
      setError(e.response?.data?.message || 'Research could not finish. Please retry or use posting only.');
    } finally { setBusy(''); }
  }
  function submit(e) {
    e.preventDefault();
    if (!job) return run('extract', {text:input}, 'Reading posting', found =>
      setJob({...found,example:input === sample,org:'',title:''}));
    if (choices === null) return run('resolve',{company:job.company},'Finding company matches',r => setChoices(r.choices));
    report(false);
  }
  function report(postingOnly) {
    run('report',{...job,postingOnly},'Preparing your brief',r => { setData(r); window.scrollTo(0,0); });
  }
  return <div className="bg-slate-950 min-h-screen text-white">
    <main className="mx-auto max-w-6xl px-4 sm:px-8 py-6 pb-20">
      <nav className="flex items-center justify-between mb-10 text-sm">
        <Link to="/" className="flex gap-2 items-center font-semibold"><img src="/career.svg" width="32" height="32" alt=""/>Career Intelligence</Link>
        <Link to={signedIn ? '/dashboard' : '/login'} className="text-teal-300">{signedIn ? 'Dashboard' : 'Sign in'}</Link>
      </nav>
      {data ? <Brief data={data} job={job} reset={() => setData(null)}/> :
        <div className="max-w-3xl mx-auto">
          <p className={eyebrow}>Company intelligence</p>
          <h1 className="mt-4 text-3xl sm:text-5xl font-semibold tracking-tight">{!job ? 'Research a role before you apply' : 'Confirm the employer'}</h1>
          <p className="mt-4 mb-7 text-slate-300">{!job ? 'Explore public projects, business results and skills without connecting GitHub.' : 'Check the name and select the right company before researching. Use public details only.'}</p>
          <form onSubmit={submit} className={box}>
            <fieldset disabled={!!busy} className="space-y-5 min-w-0">
              {!job ? <>
                <div className="flex justify-between gap-2 text-sm">
                  <label htmlFor="description">Job description or listing URL</label>
                  <button type="button" className="text-teal-300 underline" onClick={() => setInput(sample)}>Use example</button>
                </div>
                <textarea value={input} id="description" required minLength={3} maxLength={15000} rows={10} className={field} onChange={e => setInput(e.target.value)} placeholder="Paste a posting or a Greenhouse, Lever or Ashby job URL" />
                <p className="text-sm text-slate-400">Remove private details. The posting is processed for this request and discarded. Job links are read through supported board APIs.</p>
              </> : <>
                {job.truncated && <p role="alert">The listing exceeds 15,000 characters. Review and trim the original before comparing.</p>}
                {['company','role','location','org'].map((key,i) => <label className="block text-sm" key={key}>
                  {['Company name','Job title','Location','GitHub organization (optional)'][i]}
                  <input className={field} required={!i} value={job[key] || ''} maxLength={[85,110,110,39][i]}
                    onChange={e => {setJob({...job,[key]:e.target.value,...(!i ? {title:''} : {})}); if (!i) setChoices(null);}} />
                </label>)}
                <button className="text-sm text-teal-300 underline" type="button" onClick={() => {setInput(job.text);setJob(null);setChoices(null);}}>Edit posting</button>
                {choices !== null && (choices.length ? <label className="block text-sm">Company reference
                  <select required className={field} value={job.title} onChange={e => setJob({...job,title:e.target.value})}>
                    <option value="">Select the right organization</option>
                    {choices.map(c => <option key={c.title}>{c.title}</option>)}
                  </select>
                  {job.title && <a target="_blank" rel="noreferrer" className="inline-block mt-2 text-teal-300 underline" href={choices.find(c => c.title === job.title)?.url}>Inspect reference</a>}
                </label> : <p className="text-sm text-amber-200">No reference found. Continue with name-based results only if the name is unambiguous.</p>)}
                <p className="text-xs text-slate-400">Research sends the public company name and organization to source providers. Extended search can also use job title and location. Posting only skips external research.</p>
              </>}
              <div className="flex flex-wrap gap-4 items-center">
                <button className={primary} disabled={!!busy}>
                  {busy ? <LoaderCircle className="animate-spin" size={17}/> : <Search size={17}/>}
                  {busy || (!job ? 'Read posting' : choices === null ? 'Find company' : 'Research company')}
                </button>
                {job && <button type="button" className="text-teal-300 underline" disabled={!job.company?.trim()} onClick={() => report(true)}>Posting only</button>}
              </div>
              {error && <p role="alert" className="text-amber-200">{error}</p>}
            </fieldset>
          </form>
        </div>}
    </main>
  </div>;
}
