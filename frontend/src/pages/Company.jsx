import { currentUser, workspace } from '../navigation';
import Tour from '../Tour';
import { SiteHeader } from '../components/Frame';
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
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
const field =
  'block mt-2 rounded-xl w-full bg-slate-950 border border-slate-600 px-4 py-3 text-base text-white focus:outline-teal-300';
const primary =
  'inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 bg-teal-300 text-slate-950 font-semibold hover:bg-teal-200 disabled:opacity-50';
const eyebrow = 'uppercase text-xs font-semibold tracking-widest text-teal-300';
const date = (value) =>
  value && Number.isFinite(Date.parse(value))
    ? new Date(value).toISOString().slice(0, 10)
    : 'Date unavailable';

export function Practice({ data }) {
  const [current, question] = useState(0);
  return (
    <section className={box}>
      <p className={eyebrow}>Suggested practice · Inferred</p>
      <h3 className="text-xl font-semibold my-2">{data.title}</h3>
      <p className="text-slate-200">
        {data.task} {data.test}
      </p>
      <p className="text-sm mt-3 text-teal-200">{data.skills.join(' · ')}</p>
      <h4 className="font-semibold mt-5">Résumé preparation</h4>
      <p className="mt-2 text-sm text-slate-300">{data.resumePrompt}</p>
      <h4 className="font-semibold mt-5">Interview practice</h4>
      {!!data.questions.length && (
        <div className="studyCard">
          <small>
            Question {current + 1} of {data.questions.length}
          </small>
          <p aria-live="polite">{data.questions[current]}</p>
          <details key={current}>
            <summary>Show a response tip</summary>Start with a real situation. Explain your choice, the
            trade-off and how you checked the result.
          </details>
          <button onClick={() => question((current + 1) % data.questions.length)}>Next question →</button>
        </div>
      )}

      <p className="mt-5 text-xs text-slate-400">
        {data.method} · Practice prompts are suggestions, not reported interview questions.
      </p>
    </section>
  );
}

function Sources({ heading, source, records = source?.records }) {
  const [expanded, expand] = useState(false);
  if (!records?.length) return null;
  return (
    <section className={box}>
      <h3 className="font-semibold text-lg">{heading}</h3>
      {source?.checked && <p className="text-xs text-slate-400 mt-1">Checked {date(source.checked)}</p>}

      {records.slice(0, expanded ? records.length : 4).map((item, index) => (
        <article key={index} className="mt-4 border-t border-slate-700 pt-4">
          <p className="text-xs text-amber-200 mb-1">{item.confidence}</p>
          {item.name && <h4 className="font-semibold mb-1">{item.name}</h4>}
          <p className="text-sm text-slate-200 leading-relaxed">{item.text}</p>
          {item.technologies?.length > 0 && <p className="text-sm mt-2">{item.technologies.join(' · ')}</p>}
          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex gap-1 items-center text-teal-300 mt-2 text-xs underline"
          >
            {item.source} · {date(item.date)} <ArrowUpRight size={13} />
          </a>
        </article>
      ))}
      {records.length > 4 && (
        <button className="moreSources" onClick={() => expand(!expanded)}>
          {expanded ? 'Show fewer' : 'Show all ' + records.length + ' records'}
        </button>
      )}
    </section>
  );
}

function EvidenceExplorer({ groups }) {
  const [selected, select] = useState(0);
  const available = groups.filter(([, source, records = source?.records]) => records?.length);
  if (!available.length) return null;
  const [heading, source, items = source.records] = available[selected];
  const financial = heading === 'Annual financial record';
  const amounts = financial
    ? items.map((item) => Number(item.text.split(' · USD ').pop().replaceAll(',', '')))
    : [];
  const peak = Math.max(...amounts.map(Math.abs));
  return (
    <div className="explorer">
      <div className="sourceMenu">
        {available.map(([name, provider, rows = provider.records], i) => (
          <button key={name} aria-pressed={selected === i} onClick={() => select(i)}>
            <b>{name}</b>
            <span>{rows.length}</span>
          </button>
        ))}
      </div>
      <div className="sourcePanel">
        {financial && peak > 0 && (
          <figure className="money">
            <figcaption>Annual results · USD</figcaption>
            {items.map((item, i) => (
              <div key={item.name}>
                <span>{item.name.replace(' · year ended ', ' · ').slice(0, -6)}</span>
                <div>
                  <i
                    style={{
                      width: (Math.abs(amounts[i]) / peak) * 100 + '%',
                      background: amounts[i] < 0 ? '#e47679' : undefined,
                    }}
                  />
                </div>
                <b>
                  {new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 2 }).format(
                    amounts[i],
                  )}
                </b>
              </div>
            ))}
          </figure>
        )}
        <Sources key={heading} heading={heading} source={source} records={items} />
      </div>
    </div>
  );
}

// Save only posting text and checked days. Rebuild findings from fresh sources.
function draftKey() {
  return 'ci:study:' + (currentUser()?.id || 'guest');
}
function studyDraft() {
  try {
    const item = JSON.parse(sessionStorage.getItem(draftKey()));
    if (item?.expires > Date.now() && typeof item.text === 'string' && Array.isArray(item.days)) return item;
    sessionStorage.removeItem(draftKey());
  } catch { /* Tab storage may be disabled. */ }
  return null;
}
function Brief({ data, job, reset }) {
  const navigate = useNavigate();
  const { company, role, location, posting, preparation, sources } = data;
  const signedIn = currentUser();
  const news = (type) => sources.news?.records.filter((r) => r.category === type);
  const [tab, setTab] = useState('Role');
  function open(next) {
    setTab(next);
    document.querySelector('.briefHero')?.scrollIntoView({ block: 'start' });
  }
  const [skill, select] = useState(null);
  const [done, mark] = useState(() => {
    const saved = studyDraft();
    return saved?.text === job.text && saved.role === role && saved.company === company
      ? preparation.plan.filter(p => saved.days.includes(JSON.stringify(p))).map(p => p.day) : [];
  });
  const [progress, setProgress] = useState('');
  function checkDay(days) {
    mark(days);
    try {
      if (days.length) {
        sessionStorage.setItem(draftKey(), JSON.stringify({
          text: job.text, role, company, expires: Date.now() + 1800000,
          days: preparation.plan.filter(p => days.includes(p.day)).map(p => JSON.stringify(p)),
        }));
      } else if (studyDraft()?.text === job.text) sessionStorage.removeItem(draftKey());
      setProgress(days.length ? 'Progress saved in this tab.' : 'Progress cleared.');
    } catch { setProgress('Storage unavailable. Progress lasts until you leave this page.'); }
  }
  const tabs = [
    'Role',
    ...(Object.keys(sources).length ? ['Company'] : []),
    'Practice',
    ...(preparation.plan.length ? ['My week'] : []),
  ];
  const missing = Object.entries(sources)
    .filter(([, s]) => s?.state === 'unavailable')
    .map(([key]) => key);
  const workplace = Object.entries({
    interviews: 'Interview reports',
    workplace: 'Employee perspectives',
    compensation: 'Compensation reports',
    engineering: 'Engineering culture',
    careers: 'Career paths',
  }).filter(([key]) => sources[key]?.records?.length);
  const facts = [
    ['Responsibilities', 'responsibilities'],
    ['Experience and other criteria', 'expectations'],
    ['Compensation', 'pay'],
    ['Hiring process', 'hiring'],
  ];
  const seen = new Set();
  const groups = facts.map(([label, key]) => [
    label,
    posting[key].filter((line) => {
      if (seen.has(line)) return false;
      seen.add(line);
      return true;
    }),
  ]);
  function continueToMatch() {
    sessionStorage.setItem(
      'companyJob',
      JSON.stringify({ company, role, text: job.text, expires: Date.now() + 1800000 }),
    );
    navigate(signedIn ? '/dashboard/gaps' : '/register');
  }
  return (
    <div className="space-y-5 [overflow-wrap:anywhere]">
      <div className="flex items-center justify-between gap-2">
        <p className={eyebrow}>Company brief</p>
        <button onClick={reset} className="text-sm underline text-slate-300">
          Edit research
        </button>
      </div>
      <div className="briefHero">
        <h1 className="text-4xl font-bold tracking-tight">{company}</h1>
        <p className="text-slate-300">{[role, location].filter(Boolean).join(' · ')}</p>
      </div>
      <div className="chapters" role="group" aria-label="Explore the brief">
        {tabs.map((label, i) => (
          <button key={label} aria-pressed={tab === label} onClick={() => open(label)}>
            {label}{label==='My week' && <span> · {done.length}/{preparation.plan.length}</span>}
          </button>
        ))}
      </div>
      {tab === 'Role' && (
        <>
          <section className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
            <div className={box}>
              <p className={eyebrow}>Confirmed in the supplied posting</p>
              <h2 className="my-3 text-2xl font-semibold">Role requirements</h2>
              {job.url ? (
                <a
                  href={job.url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sm text-teal-300 underline"
                >
                  Original listing · {date(job.date)}
                </a>
              ) : (
                <p className="text-sm text-slate-400">
                  {job.example
                    ? 'Illustrative example only. This is not a live vacancy.'
                    : 'Source · Pasted text. Verify the original listing.'}
                </p>
              )}
              {!!posting.skills.length && (
                <p className="mt-3 text-sm">Choose a skill to see where it appears in the posting.</p>
              )}
              {['Required', 'Preferred', 'Unspecified'].map((priority) => {
                const skills = posting.skills.filter((s) => s.priority === priority);
                return (
                  skills.length > 0 && (
                    <div key={priority} className="mt-5">
                      <h3 className="text-sm font-medium mb-2">
                        {priority === 'Unspecified' ? 'Mentioned without priority' : priority}
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {skills.map((s) => (
                          <button
                            key={s.name}
                            onClick={() => select(s)}
                            aria-pressed={skill === s}
                            className="skillChip"
                          >
                            {s.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  )
                );
              })}
              {!posting.skills.length && (
                <p className="mt-4">No recognized technical skills. Review the original wording.</p>
              )}
              {skill && (
                <blockquote className="studyCard" aria-live="polite">
                  <b>{skill.name}</b>
                  <p>{skill.quote}</p>Which project could you use to demonstrate this?
                </blockquote>
              )}
              {groups.map(
                ([label, lines]) =>
                  lines.length > 0 && (
                    <div className="mt-4" key={label}>
                      <h3 className="font-semibold">{label}</h3>
                      {lines.map((line) => (
                        <p key={line} className="mt-1 text-sm text-slate-300">
                          {line}
                        </p>
                      ))}
                    </div>
                  ),
              )}

              <details className="mt-5 text-sm">
                <summary className="text-teal-200 cursor-pointer">Check posting text</summary>
                <p className="mt-3 whitespace-pre-wrap">{job.text}</p>
              </details>
            </div>
            <div className="space-y-5">
              {workspace(signedIn?.accessRole) === '/dashboard' && (
              <section className="rounded-2xl border border-teal-700 bg-teal-950/50 p-6">
                <h2 className="font-semibold text-lg">What can you demonstrate?</h2>
                <p className="my-3 text-sm text-slate-300">
                  Compare only the posting against your résumé, quiz results and any GitHub evidence. Research
                  never adds requirements.
                </p>
                <button className={primary} onClick={continueToMatch}>
                  {signedIn ? 'Compare my evidence' : 'Create account to compare'} <ArrowRight size={16} />
                </button>
                <p className="mt-3 text-xs text-slate-400">
                  Continuing keeps a draft in this tab for transfer to Job Match. It expires after 30 minutes.
                </p>
              </section>
              )}
              <button className="nextTask" onClick={() => open('Practice')}>
                <small>Try a project →</small>
                {preparation.title}
              </button>
            </div>
          </section>
        </>
      )}
      {tab === 'Practice' && <Practice data={preparation} />}
      {tab === 'Company' && (
        <>
          <section className="pt-4">
            <p className={eyebrow}>Observed · Public sources</p>
            <h2 className="mt-2 text-2xl font-semibold">Company record</h2>
            <p className="mt-2 text-sm text-slate-300">
              Check employer identity, dates and location before relying on a result. Headlines and
              organization name matches can refer to other employers. Missing evidence does not rule out
              risks.
            </p>
            {data.careersUrl && (
              <a
                className="mt-3 text-teal-300 inline-flex items-center gap-1 underline"
                href={data.careersUrl}
                target="_blank"
                rel="noreferrer"
              >
                Official careers site <ArrowUpRight size={14} />
              </a>
            )}
            {missing.length > 0 && <p className="my-3 text-sm">Unavailable sources · {missing.join(', ')}</p>}
            {!Object.values(sources).some((s) => s?.records?.length) && (
              <p className="studyCard">
                No public records were retrieved. Verify the company name or try again later. You can still
                practice using the posting.
              </p>
            )}
          </section>
          <div className="space-y-6">
            <EvidenceExplorer
              groups={[
                ['Business and products', sources.overview],
                ['Public projects and technology', sources.projects, preparation.projects],
                ['Annual financial record', sources.financials],
                ['Reported developments', sources.news, news('news')],
                ['Other public openings', sources.openings],
                ['Reported hiring activity', sources.news, news('hiring')],
                ['Potential risks to investigate', sources.news, news('risk')],
              ]}
            />
            {workplace.length > 0 && (
              <section className={box}>
                <h3 className="font-semibold text-lg">Workplace and hiring research</h3>
                <p className="text-sm text-slate-300 mt-2">
                  {data.searchEnabled
                    ? 'Third-party reports may vary by location and team.'
                    : 'Based on recent headlines. Extended search for employee reviews and role-specific compensation is off.'}
                </p>
                {workplace.map(([key, label]) => (
                  <details key={key} className="mt-4 border-t border-slate-700 pt-3">
                    <summary className="cursor-pointer text-sm">
                      {label} · {sources[key]?.records.length || 0} sources
                    </summary>
                    <Sources heading={label} source={sources[key]} />
                  </details>
                ))}
              </section>
            )}
          </div>
        </>
      )}
      {tab === 'My week' && (
        <section className={box}>
          <h2 className="font-semibold text-xl">Seven-day preparation plan</h2>
          <p className="my-3" aria-live="polite">
            {done.length} of {preparation.plan.length} complete · Checking a day keeps this posting and progress in this tab for 30 minutes, replacing any previous plan.
          </p>
          <p role="status">{progress}</p>
          {done.length > 0 && <button className="underline mb-3" onClick={() => checkDay([])}>Clear saved progress</button>}
          <progress
            className="w-full accent-indigo-500"
            aria-label="Completed practice days"
            max={preparation.plan.length}
            value={done.length}
          />
          <div className="week">
            {preparation.plan.map((p) => (
              <label key={p.day}>
                <input
                  type="checkbox"
                  checked={done.includes(p.day)}
                  onChange={(e) =>
                    checkDay(e.target.checked ? [...done, p.day] : done.filter((d) => d !== p.day))
                  }
                />
                <span>
                  <b>
                    Day {p.day} · {p.minutes} min
                  </b>
                  {p.task}
                </span>
              </label>
            ))}
          </div>
        </section>
      )}
      {tabs.indexOf(tab) < tabs.length - 1 && (
        <button className={primary} onClick={() => open(tabs[tabs.indexOf(tab) + 1])}>
          Next · {tabs[tabs.indexOf(tab) + 1]} <ArrowRight size={16} />
        </button>
      )}
    </div>
  );
}

export default function Company({embedded=false}) {
  const Content = embedded ? 'div' : 'main';
  const listing = useLocation().state?.listing;
  const [resume, setResume] = useState(studyDraft);
  const [input, setInput] = useState(typeof listing==='string'?listing.slice(0,15000):'');
  const [job, setJob] = useState(null);
  const [choices, setChoices] = useState(null);
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  async function run(action, body, label, apply) {
    setBusy(label);
    setError('');
    try {
      const result = await api.post('/intelligence/' + action, body, { timeout: 45000 });
      apply(result.data);
    } catch (e) {
      setError(e.response?.data?.message || 'Research could not finish. Please retry or use posting only.');
    } finally {
      setBusy('');
    }
  }
  function submit(e) {
    e.preventDefault();
    if (!job)
      return run('extract', { text: input }, 'Reading posting', (found) =>
        setJob({ ...found, example: input === sample, org: '', title: '' }),
      );
    if (choices === null)
      return run('resolve', { company: job.company }, 'Finding company matches', (r) =>
        setChoices(r.choices),
      );
    report(false);
  }
  function report(postingOnly) {
    run('report', { ...job, postingOnly }, 'Preparing your brief', (r) => {
      setData(r);
      window.scrollTo(0, 0);
    });
  }
  return (
    <div className="researchPage text-white" data-contained={embedded}>
      {!embedded && <SiteHeader/>}
      <Content className="researchInner">
        {data ? (
          <Brief data={data} job={job} reset={() => setData(null)} />
        ) : (
          <div className="split research">
            <Tour />
            <div className="researchForm">
              <ol className="researchSteps" aria-label="Research steps">
                {['Job posting','Employer','Brief'].map((label,i)=><li key={label} aria-current={i===(job?1:0)?'step':undefined}>{i+1} · {label}</li>)}
              </ol>
              <h1 className="mt-4 text-3xl sm:text-4xl font-semibold tracking-tight">
                {!job ? 'Research a role before you apply' : 'Confirm the employer'}
              </h1>
              <p className="mt-4 mb-7 text-slate-300">
                {!job
                  ? 'Explore public projects, business results and skills without connecting GitHub.'
                  : 'Check the name and select the right company before researching. Use public details only.'}
              </p>
              <form onSubmit={submit}>
                <fieldset disabled={!!busy} className="space-y-5 min-w-0">
                  {!job ? (
                    <>
                      {resume && <div className="p-4 rounded-xl border border-teal-600 space-y-2">
                        <b>Recent plan · {resume.company}</b>
                        <p>{resume.days.length} days checked. Reload the posting and run research again to refresh the brief.</p>
                        <div className="flex flex-wrap gap-4">
                          <button type="button" className="underline" onClick={() => {
                            const saved = studyDraft();
                            if (saved) setInput(saved.text);
                            else setError('This plan expired. Paste the posting again.');
                            setResume(null);
                          }}>Load saved posting</button>
                          <button type="button" className="underline" onClick={() => {
                            sessionStorage.removeItem(draftKey()); setResume(null);
                          }}>Forget plan</button>
                        </div>
                      </div>}
                      <div className="flex justify-between gap-2 text-sm">
                        <label htmlFor="description">Job description or listing URL</label>
                        <button
                          type="button"
                          className="text-teal-300 underline"
                          onClick={() => setInput(sample)}
                        >
                          Use example
                        </button>
                      </div>
                      <textarea
                        value={input}
                        id="description"
                        required
                        minLength={3}
                        maxLength={15000}
                        rows={10}
                        className={field}
                        onChange={(e) => setInput(e.target.value)}
                        placeholder="Paste a posting or a Greenhouse, Lever or Ashby job URL"
                      />
                      <p className="text-sm text-slate-400">
                        Remove private details. The posting is processed for this request and discarded. Job
                        links are read through supported board APIs.
                      </p>
                    </>
                  ) : (
                    <>
                      {job.truncated && (
                        <p role="alert">
                          The listing exceeds 15,000 characters. Review and trim the original before
                          comparing.
                        </p>
                      )}
                      <div className="pairs">
                        {['company', 'role', 'location', 'org'].map((key, i) => (
                          <label className="block text-sm" key={key}>
                            {['Company name', 'Job title', 'Location', 'GitHub organization (optional)'][i]}
                            <input
                              className={field}
                              required={!i}
                              value={job[key] || ''}
                              maxLength={[85, 110, 110, 39][i]}
                              onChange={(e) => {
                                setJob({ ...job, [key]: e.target.value, ...(!i ? { title: '' } : {}) });
                                if (!i) setChoices(null);
                              }}
                            />
                          </label>
                        ))}
                      </div>
                      <button
                        className="text-sm text-teal-300 underline"
                        type="button"
                        onClick={() => {
                          setInput(job.text);
                          setJob(null);
                          setChoices(null);
                        }}
                      >
                        Edit posting
                      </button>
                      {choices !== null &&
                        (choices.length ? (
                          <label className="block text-sm">
                            Company reference
                            <select
                              required
                              className={field}
                              value={job.title}
                              onChange={(e) => setJob({ ...job, title: e.target.value })}
                            >
                              <option value="">Select the right organization</option>
                              {choices.map((c) => (
                                <option key={c.title}>{c.title}</option>
                              ))}
                            </select>
                            {job.title && (
                              <a
                                target="_blank"
                                rel="noreferrer"
                                className="inline-block mt-2 text-teal-300 underline"
                                href={choices.find((c) => c.title === job.title)?.url}
                              >
                                Inspect reference
                              </a>
                            )}
                          </label>
                        ) : (
                          <p className="text-sm text-amber-200">
                            No reference found. Continue with name-based results only if the name is
                            unambiguous.
                          </p>
                        ))}
                      <p className="text-xs text-slate-400">
                        Research sends the public company name and organization to source providers. Extended
                        search can also use job title and location. Posting only skips external research.
                      </p>
                    </>
                  )}
                  <div className="flex flex-wrap gap-4 items-center">
                    <button className={primary} disabled={!!busy}>
                      {busy ? <LoaderCircle className="animate-spin" size={17} /> : <Search size={17} />}
                      {busy ||
                        (!job ? 'Read posting' : choices === null ? 'Find company' : 'Research company')}
                    </button>
                    {job && (
                      <button
                        type="button"
                        className="text-teal-300 underline"
                        disabled={!job.company?.trim()}
                        onClick={() => report(true)}
                      >
                        Posting only
                      </button>
                    )}
                  </div>
                  {error && (
                    <p role="alert" className="text-amber-200">
                      {error}
                    </p>
                  )}
                </fieldset>
              </form>
            </div>
          </div>
        )}
      </Content>
    </div>
  );
}
