import { currentUser, workspace } from './navigation';
import Tour from './Tour';
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, ArrowRight, ArrowUpRight, Code2, GraduationCap, BriefcaseBusiness, GitBranch, FileText, Check, Compass, LockKeyhole, Search, Map, Send, ShieldCheck, MessagesSquare } from 'lucide-react';
import { Brand, Theme, milestone } from './Experience';
import './landing.css';

const studentSteps = [
  [Search,'Explore a role','Paste a job description to research the employer and identify the skills the team asks for.'],
  [GitBranch,'Connect your work','Compare a résumé and sampled GitHub code with the requirements. Check the source behind each match.'],
  [Map,'Plan your week','Use the gaps to pick a skill, take a short assessment and track your next project milestone.']
];
const recruiterSteps = [
  [ShieldCheck,'Verify your account','Request recruiter access with your work details. An administrator checks your affiliation.'],
  [Send,'Invite a candidate','Create a position and invite a candidate to share one project. They choose the references you can review.'],
  [MessagesSquare,'Prepare an interview','Use project-specific discussion prompts and record private observations. Hiring decisions stay with your team.']
];
const sample = [
  ['React','Project match','The sample includes a state hook in Cart.jsx. Open the file to review how it handles quantity changes.',Code2],
  ['Node.js','Résumé only','The résumé mentions an API project. The sampled files do not include its backend.',FileText],
  ['Testing','Unknown','No test files appeared in the sample. Private work and files outside the sample may be missing.',Search]
];
function Preview({ hiring }) {
  const [index,set] = useState(0);
  const [name,,detail] = sample[index];
  return <div className="stage">
    <div className="orbit"/><div className="orbit second"/>
    <div className="preview">
      <div className="row"><span className="micro"><span className="spark"/>Example {hiring?'application':'report'}</span><span className="dots">•••</span></div>
      <div className="row report-title"><div><h2>{hiring?'Cart project':'Frontend developer'}</h2><span><GitBranch size={15}/> sample / storefront</span></div>
      <svg height="74" width="74" viewBox="0 0 80 80" aria-label="One of three requirements matched in code" role="img">
        {[0,1,2].map(n => <circle key={n} cx="40" cy="40" r="33" fill="none" stroke={n===0?'#63dfc0':'#454565'} strokeWidth="7" strokeDasharray="60 150" strokeLinecap="round" transform={'rotate('+(n*120-85)+' 40 40)'}/>)}
        <text x="40" y="46" fill="white" fontSize="17" fontWeight="700" textAnchor="middle">1 / 3</text>
      </svg></div>
      <p className="preview-instruction">Select a skill to inspect the evidence</p>
      {sample.map(([skill,state,,Icon],i) => <button key={skill} aria-pressed={index===i} className="row evidence" onClick={() => {set(i);milestone('sample_skill')}}>
        <Icon size={18}/>{skill}<span>{hiring&&i===1?'Not shared':state}</span></button>)}
      <div className="insight" aria-live="polite"><strong>{name} evidence</strong><p>{hiring && index===1?'The candidate shared a frontend project. Their résumé and private practice history stay private.':detail}</p></div>
    </div>
    <div className="seal"><Check size={17}/>{hiring?'Shared with consent':index===0?'Code reference found':index===1?'Résumé mention only':'Needs verification'}</div>
  </div>;
}
export default function App() {
  const [menu, setMenu] = useState(false);
  const user = currentUser();
  const location = useLocation();
  const navigate = useNavigate();
  const hiring = location.pathname === '/recruiters' ||
    (user?.accessRole === 'recruiter' && location.search !== '?view=candidate');
  const home = workspace(user?.accessRole);
  const candidate = home === '/dashboard';
  const destination = user ? (candidate ? '/access' : home) : '/register?intent=hiring';
  const choose = value => {navigate(value ? '/recruiters' : user?.accessRole === 'recruiter' ? '/?view=candidate' : '/'); milestone(value?'recruiter_view':'student_view');};
  return <div className={'landing' + (hiring ? ' employerLanding' : '')}><a className="skip" href="#intro">Skip to content</a>
    <header className="siteBar" onKeyDown={event => {
      if (event.key === 'Escape' && menu) {
        setMenu(false);
        event.currentTarget.querySelector('.menuToggle').focus();
      }
    }} onBlur={event => {
      if (!event.currentTarget.contains(event.relatedTarget)) setMenu(false);
    }}><div className="shell row"><Brand/>
      <div className="row navActions"><Theme/><Link className="pill outline" to={user?home:'/login'}>{user?'Workspace':'Sign in'} <ArrowUpRight size={16}/></Link>
        <button type="button" className="menuToggle" aria-label="Navigation" aria-controls="public-nav" aria-expanded={menu} onClick={()=>setMenu(!menu)}>{menu?<X/>:<Menu/>}</button>
      </div>
      <nav id="public-nav" className={menu?'expanded':''} onClick={()=>setMenu(false)}><Link to="/jobs">Find jobs</Link><a href="#steps">How it works</a><a href="#example">Sample report</a></nav>
    </div></header>
    <main id="intro">
      <div className="shell hero">
        <div>
          <div className="switcher" role="group" aria-label="Choose your experience">
            <button aria-pressed={!hiring} onClick={()=>choose(false)}><GraduationCap size={18}/>Students & candidates</button>
            <button aria-pressed={hiring} onClick={()=>choose(true)}><BriefcaseBusiness size={16}/>Recruiters</button>
          </div>
          <h1>{hiring?'Interview with':'Find your role.'}<br/><em>{hiring?'real projects.':'Build your skills.'}</em></h1>
          <p className="lead">{hiring?'Turn a candidate’s shared GitHub project into seven interview questions with code references and private notes.':'Compare your GitHub projects with a job description and get a seven-day plan to close the gaps.'}</p>
          <div className="actions"><Link className="pill primary" to={hiring?destination:'/research'} onClick={()=>milestone(hiring?'access_start':'research_start')}>
            {hiring ? !candidate?'Open workspace':'Request recruiter access':'Research a company'}<ArrowRight size={19}/></Link>
            {!hiring && candidate && <Link className="pill outline" to={user?'/dashboard/gaps':'/register'}>{user?'Job match':'Create account'}</Link>}
          </div>
          {!hiring && <Link className="mobileJobs" to="/jobs">Find jobs <ArrowRight size={16}/></Link>}
          <p className="aside"><LockKeyhole size={15}/>{hiring?'Verified recruiters only. Private interview guides.':'Start without an account or GitHub connection.'}</p>
        </div>

      </div>
      <div className="shell pathways">
        {(hiring ? [
          [BriefcaseBusiness,'Create a position','Identify skills in the job description.'],
          [Send,'Invite a candidate','Request permission to review one project.'],
          [MessagesSquare,'Prepare an interview','Follow code references and record notes.']
        ] : [
          [Search,'Find jobs','Search live boards or import a shortlist.', '/jobs'],
          [Compass,'Research a role','Explore the employer and requirements.', '/research'],
          [Map,'Track applications','Save listings and set follow-up dates.', '/dashboard/tracker']
        ]).map(([Icon,title,detail,path]) => <Link key={title} to={path || destination}>
          <Icon size={22}/><div><strong>{title}</strong><span>{detail}</span></div><ArrowUpRight size={17}/>
        </Link>)}
      </div>
      <section className="shell demonstration" id="example">
        <div>
          <span className="micro"><GitBranch size={17}/> Interactive sample</span>
          <h2>{hiring?'Ask about the work behind the code.':'What does your project prove?'}</h2>
          <p>{hiring?'Select a skill to explore the code a candidate chose to share. Use the evidence to start a conversation about their decisions.':'Try the sample storefront. Select a skill to see which requirements have code behind them and where you could add a stronger example.'}</p>
          <a href="#steps">How it works <ArrowRight size={17}/></a>
        </div>
        <Preview key={String(hiring)} hiring={hiring}/>
      </section>
      <section id="steps"><div className="shell">
        <span className="micro"><Compass size={17}/> How it works</span>
        <h2>{hiring?'From a job description to a focused interview.':'From a job description to a learning plan.'}</h2>
        <Tour steps={hiring?recruiterSteps:studentSteps}/>
      </div></section>
      <section id="privacy" className="shell"><ShieldCheck size={32}/><div><h2>Candidates control what they share.</h2>
        <p>A project snapshot goes only to the inviting recruiter. Sharing expires 30 days after the invitation and can be withdrawn earlier. Code matches alone cannot establish authorship or predict hiring outcomes.</p></div>
      </section>
    </main>
    <footer className="shell row"><Brand/><div className="row"><Link to="/terms">Terms</Link><Link to="/privacy">Privacy notice</Link><a href="#intro">Back to top ↑</a></div></footer>
  </div>;
}
