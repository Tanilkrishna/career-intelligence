import { Link } from 'react-router-dom';
import { ArrowRight, Code2, FileText, ListChecks } from 'lucide-react';

const example = [
  [Code2, 'React', 'Code and quiz', 'Explain one design choice in your project.'],
  [FileText, 'Node.js', 'Resume mention only', 'Find an example of a contribution you made.'],
  [ListChecks, 'TypeScript', 'Practice needed', 'Revisit the questions you missed.']
];

export default function App() {
  const signedIn = Boolean(localStorage.getItem('token'));
  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-6 sm:px-10">
        <div className="flex items-center gap-2 font-bold">
          <img src="/career.svg" width="36" height="36" alt="" />Career Intelligence
        </div>
        {!signedIn && <Link className="text-sm text-teal-200 hover:underline" to="/login">Sign in</Link>}
      </header>
      <main className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-12 sm:px-10 md:py-24 lg:grid-cols-[1.12fr_1fr]">
        <section>
          <p className="text-xs font-bold uppercase tracking-widest text-teal-300">Company intelligence</p>
          <h1 className="mt-5 text-4xl font-bold leading-tight tracking-tight sm:text-5xl">Know the company. Show what you can build.</h1>
          <p className="mt-6 text-lg leading-relaxed text-slate-300">Research the employer and role first. Then compare the posting with your resume, code and practice results.</p>
          <Link to="/research" className="mt-8 inline-flex items-center gap-3 rounded-xl bg-teal-300 px-6 py-4 font-bold text-slate-950 hover:bg-teal-200">
            Research a company <ArrowRight size={18} />
          </Link>
          <Link className="block mt-4 text-sm text-teal-200 underline" to={signedIn ? '/dashboard/gaps' : '/register'}>{signedIn ? 'Go straight to Job Match' : 'Create an account'}</Link>
        </section>
        <section aria-label="Example job comparison" className="rounded-3xl border border-slate-700 bg-slate-900 p-6 shadow-xl sm:p-8">
          <p className="text-xs font-bold uppercase tracking-widest text-teal-300">Example report</p>
          <h2 className="mt-2 mb-6 text-2xl font-semibold">Full-stack developer</h2>
          {example.map(([Icon, name, status, detail]) => (
            <div key={name} className="border-t border-slate-700 py-5">
              <div className="flex flex-wrap items-center gap-2">
                <Icon className="text-teal-300" size={18} />
                <strong>{name}</strong>
                <span className="ml-auto text-sm text-slate-300">{status}</span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">{detail}</p>
            </div>
          ))}
          <p className="border-t border-slate-700 pt-5 text-xs leading-relaxed text-slate-400">Code samples can miss private work. A match cannot predict hiring decisions.</p>
        </section>
      </main>
    </div>
  );
}
