import { useState } from 'react';
import api from '../services/api/client';
import { Link } from 'react-router-dom';

const groups = [
  ['Assessment results', '/skills/assessments', 'Removes the saved résumé reports, extracted keywords, declarations, assessments and practice results. PDF text extraction happens in your browser. The server processes the submitted text without saving the original document.'],
  ['Scan history', '/users/me/scans', 'Removes your saved GitHub scores, evidence, completed scan jobs and score history. This leaves your repositories, account and project records intact.']
];

export default function Privacy() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  async function clear(title, path) {
    if (!window.confirm('Permanently delete ' + title.toLowerCase() + '? This cannot be undone.')) return;
    setBusy(true);
    try {
      await api.delete(path);
      setMessage(title + ' deleted.');
    } catch (error) {
      setMessage(error.response?.data?.message || 'Deletion failed. Please retry.');
    } finally { setBusy(false); }
  }
  return <div className="privacyDesk max-w-4xl space-y-5 text-gray-100">
    <Link to="/dashboard" className="text-teal-300 underline">Back to dashboard</Link>
    <h1 className="text-2xl font-semibold">Data and privacy</h1>
    <div className="studySurface"><h2>Who can see my work?</h2><p>Sharing a project creates a separate snapshot for the inviting recruiter. To remove that snapshot and interview report, <Link to="/access" className="underline text-teal-300">withdraw sharing in Hiring &amp; access</Link>. Clearing scan history alone leaves shared snapshots in place.</p>
    </div><div className="studySurface"><h2>What gets saved?</h2><p>Results stay in your account until replaced or deleted. Job descriptions are processed without saving them to your account. Continuing from research transfers a draft in this tab to Job Match. Clear it there to remove it from dashboard memory. Public source lookups can include company, job title and location. Other signed-in users can see profile highlights, including top scores and projects.</p>
    <p>Saved jobs and follow-up dates are private. Remove them in <Link className="underline" to="/dashboard/tracker">Applications</Link>. Read the <Link className="underline" to="/privacy">Privacy notice</Link> and <Link className="underline" to="/terms">Terms of use</Link>.</p>
    </div><h2>Delete account data</h2>
    {groups.map(([title, path, description]) => <section key={path} className="bg-gray-900 rounded-xl p-5 border border-gray-700 space-y-3">
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="text-gray-300">{description}</p>
      <button disabled={busy} onClick={() => clear(title, path)} className="rounded-lg border border-rose-300 px-4 py-2 text-rose-200">Delete {title.toLowerCase()}</button>
    </section>)}
    <p role="status">{message}</p>
  </div>;
}
