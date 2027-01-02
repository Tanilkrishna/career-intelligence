import { useEffect, useState } from 'react';
import api from '../services/api/client';

const endpoint = '/skills/assessments';
const labels = {
  sectionScore: 'Structure', atsScore: 'ATS readability', skillMatchScore: 'Skill match',
  experienceScore: 'Experience', impactScore: 'Impact', projectScore: 'Projects',
  consistencyScore: 'Consistency'
};
const panel = 'studySurface rounded-2xl border border-white/10 bg-gray-900 p-5 space-y-4';
const button = 'rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold hover:bg-indigo-500 disabled:opacity-50';

function Report({ report }) {
  return <section className={panel} aria-live="polite">
    <div className="flex justify-between items-center">
      <h3 className="font-semibold">{report.role || 'General resume'} review</h3>
      <strong className="text-2xl text-teal-300">{report.finalScore}/100</strong>
    </div>
    {Object.entries(report.scores).map(([key, score]) =>
      <div key={key} className="text-sm">
        <div className="flex justify-between"><span>{labels[key]}</span><span>{score}</span></div>
        <div className="mt-1 h-1.5 rounded-full bg-gray-700">
          <div className="h-full rounded-full bg-teal-400" style={{ width: score + '%' }} />
        </div>
      </div>)}
    {report.missingKeywords.length > 0 && <p className="text-amber-200 text-sm">
      Role keywords missing from your resume — {report.missingKeywords.join(', ')}
    </p>}
    <ul className="list-disc pl-5 text-sm text-gray-300 space-y-2">
      {report.suggestions.map(s => <li key={s}>{s}</li>)}
    </ul>
  </section>;
}

function Quiz({ quiz }) {
  const [result, setResult] = useState(null);
  const [latest, setLatest] = useState(quiz.score);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const answers = quiz.questions.map((_, i) => Number(form.get(String(i))));
    setBusy(true);
    setError('');
    try {
      const response = await api.post(endpoint + '/quiz/' + quiz.id, { answers });
      setResult(response.data);
      setLatest(response.data.score);
    } catch {
      setError('Could not save your score. Try again.');
    } finally { setBusy(false); }
  }
  return <details className={panel}>
    <summary className="cursor-pointer font-semibold">
      {quiz.name}
      <span className="block mt-2 text-sm font-normal text-gray-300">
        Latest quiz {latest ?? '—'} / 100 · GitHub {quiz.github ?? '—'} / 100
      </span>
    </summary>
    <form className="space-y-5" onSubmit={submit}>
      {quiz.questions.map(({ prompt, options }, i) =>
        <fieldset key={prompt} disabled={busy || !!result}>
          <legend className="mb-2 text-sm font-medium">{prompt}</legend>
          {options.map((option, j) => <label key={option} className="flex gap-3 py-1 text-sm text-gray-300">
            <input type="radio" name={String(i)} value={j} required />{option}
          </label>)}
          {result && <p className="text-sm text-indigo-300">{result.correct[i] ? 'Correct' : 'Review this question'}</p>}
        </fieldset>)}
      {error && <p role="alert">{error}</p>}
      {result ? <button key="retry" type="button" className={button} onClick={e => {
        e.currentTarget.form.reset();
        setResult(null);
      }}>Try again</button> : <button key="submit" className={button} disabled={busy}>Check answers</button>}
    </form>
  </details>;
}

export default function Assessments() {
  const [mode, choose] = useState('Both');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    api.get(endpoint, { signal: controller.signal }).then(r => setData(r.data)).catch(() => {
      if (!controller.signal.aborted) setError('Could not load assessments. Refresh to retry.');
    });
    return () => controller.abort();
  }, []);

  async function importPdf(event) {
    const input = event.target;
    const file = input.files[0];
    if (!file) return;
    input.value = '';
    setBusy(true);
    setError('');
    try {
      const { readResume } = await import('../resumePdf');
      input.form.elements.resume.value = await readResume(file);
    } catch (err) {
      setError(err.name === 'Error' ? err.message : 'Cannot read this PDF. Try an unlocked PDF or paste the text.');
    } finally { setBusy(false); }
  }

  async function review(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setError('');
    try {
      const response = await api.post(endpoint + '/resume', { text: form.elements.resume.value });
      setData({ ...data, resume: response.data });
      api.get(endpoint).then(({ data: latest }) => setData(current =>
        current.resume === response.data ? latest : current)).catch(() => {
        setError('Review saved. Reload to update your history.');
      });
      form.reset();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not review your resume. Try again.');
    } finally { setBusy(false); }
  }

  if (!data) return error ? <p role="alert">Could not load assessments. <button className="underline" onClick={()=>window.location.reload()}>Retry</button></p> : <p role="status">Loading assessments…</p>;
  return <div className={"assessmentDesk grid gap-6 text-white "+(mode==='Both'?'lg:grid-cols-2':'')}>
    <div className="col-span-full">
      <h1>Assessments</h1>
      <p className="text-gray-300 mt-2">Review your résumé or check one skill at a time. Use your results to choose what to practice next.</p>
    </div>
    <div className="railSwitch col-span-full" role="group" aria-label="Assessment view">
      {['Both','Résumé','Quizzes'].map(view=><button key={view} aria-pressed={view===mode} onClick={()=>choose(view)}>{view}</button>)}
    </div>
    <div hidden={mode==='Quizzes'} className="space-y-4">
      <form onSubmit={review} className={panel}>
        <h2 className="text-xl font-semibold">Resume review</h2>
        <p className="text-sm text-gray-300">Paste 100–15,000 characters for a rule-based review. We keep your latest report and up to 30 scores. We discard the text after scoring.</p>
        <label className="block text-sm text-indigo-200">Import PDF · up to 5 MB and 10 pages
          <input type="file" accept=".pdf,application/pdf" onChange={importPdf} disabled={busy}
            className="block mt-2 w-full file:rounded-lg file:bg-indigo-950 file:text-indigo-200 file:p-2 file:mr-3" />
        </label>
        <p className="text-xs text-gray-400">PDFs are read in your browser. Check the extracted text before submitting it for review.</p>
        <textarea name="resume" aria-label="Resume text" required minLength={100} maxLength={15000}
          readOnly={busy} rows={7} placeholder="Paste your resume here…"
          className="w-full rounded-xl bg-gray-950 p-4 border border-gray-700 text-sm" />
        {error && <p role="alert">{error}</p>}
        <button className={button} disabled={busy}>{busy ? 'Processing…' : 'Review resume'}</button>
      </form>
      {data.resume && <Report report={data.resume} />}
      {data.resumeHistory?.length > 0 && <details className="mt-4">
        <summary className="cursor-pointer text-teal-200">Resume review history</summary>
        <ol>{[...data.resumeHistory].reverse().map(({ role, score, at }, i) =>
          <li className="mt-2 text-sm" key={i}>{new Date(at).toLocaleDateString()} · {role || 'General resume'} · {score}/100</li>)}</ol>
      </details>}
    </div>
    <section hidden={mode==='Résumé'} className="space-y-4">
      <h2 className="text-xl font-semibold">Skill checks</h2>
      <p className="text-sm text-gray-300">Answer three questions per skill. Compare your latest result with your GitHub evidence. Practice scores do not change your career score.</p>
      <p className="checkCount">{data.quizzes.length} available · {data.quizzes.filter(q=>q.score!=null).length} attempted</p>
      {data.quizzes.map(quiz => <Quiz key={quiz.id} quiz={quiz} />)}
    </section>
  </div>;
}
