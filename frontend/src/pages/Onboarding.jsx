import posthog from 'posthog-js';
import { afterLogin, destination } from '../navigation';
import { Brand, Theme } from '../Experience';
import { readDraft } from '../jobDraft';
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import apiClient from '../services/api/client';
import { useToast } from '../components/ToastProvider';
import { Code, Server, Layers, Loader2, ArrowRight, Check, ChevronRight, Monitor, Database, Cpu, Globe } from 'lucide-react';

const ROLES = [
  {
    id: 'Frontend Engineer',
    title: 'Frontend Engineer',
    icon: <Code size={32} className="text-blue-400" />,
    color: 'from-blue-600 to-cyan-600',
    description: 'Focus on UI/UX, React, and browser performance.'
  },
  {
    id: 'Backend Engineer',
    title: 'Backend Engineer',
    icon: <Server size={32} className="text-emerald-400" />,
    color: 'from-emerald-600 to-teal-600',
    description: 'Focus on APIs, databases, and system architecture.'
  },
  {
    id: 'Fullstack JavaScript Engineer',
    title: 'Fullstack Engineer',
    icon: <Layers size={32} className="text-indigo-400" />,
    color: 'from-indigo-600 to-purple-600',
    description: 'Master both ends of the stack to build complete apps.'
  }
];

const STACKS = [
  {
    id: 'frontend',
    title: 'Frontend (React)',
    icon: <Monitor size={24} className="text-blue-400" />,
    desc: 'React, Vite, CSS Frameworks'
  },
  {
    id: 'backend',
    title: 'Backend (Node)',
    icon: <Database size={24} className="text-emerald-400" />,
    desc: 'Node.js, Express, Databases'
  },
  {
    id: 'fullstack',
    title: 'Fullstack (MERN)',
    icon: <Globe size={24} className="text-indigo-400" />,
    desc: 'MongoDB, Express, React, Node'
  },
  {
    id: 'custom',
    title: 'Custom Stack',
    icon: <Cpu size={24} className="text-rose-400" />,
    desc: 'Choose your specific tools'
  }
];

const TECH_OPTIONS = [
  'React', 'Next.js', 'Node', 'Express', 'MongoDB', 'PostgreSQL', 'TypeScript', 'GraphQL'
];

const EXPERIENCE_LEVELS = [
  { id: 'Beginner', title: 'Beginner', desc: 'Just starting my coding journey' },
  { id: 'Intermediate', title: 'Intermediate', desc: 'Built a few projects already' },
  { id: 'Advanced', title: 'Advanced', desc: 'Experienced with production code' }
];

const TIME_OPTIONS = [
  { id: 15, title: '15 min/day', desc: 'Light pace' },
  { id: 30, title: '30 min/day', desc: 'Standard pace' },
  { id: 60, title: '1 hour/day', desc: 'Focused growth' },
  { id: 120, title: '2+ hours/day', desc: 'Career accelerator' }
];

const Onboarding = () => {
  const previous = JSON.parse(localStorage.getItem('user') || '{}');
  const [goal, setGoal] = useState(previous.careerGoal || 'learn');
  const [step, setStep] = useState(1);
  const [selectedRole, setSelectedRole] = useState(()=>ROLES.find(item=>item.id===previous.targetRole) || null);
  const [selectedStack, setSelectedStack] = useState(()=>STACKS.find(item=>item.id===previous.techStack) || null);
  const [customTech, setCustomTech] = useState(previous.customTechnologies || []);
  const [selectedExp, setSelectedExp] = useState(()=>EXPERIENCE_LEVELS.find(item=>item.id===previous.experienceLevel) || null);
  const [selectedTime, setSelectedTime] = useState(()=>TIME_OPTIONS.find(item=>item.id===previous.dailyTime) || null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const toast = useToast();

  const toggleTech = (tech) => {
    setCustomTech(prev =>
      prev.includes(tech) ? prev.filter(t => t !== tech) : [...prev, tech]
    );
  };

  const handleComplete = async () => {
    if (previous.targetRole && previous.targetRole!==selectedRole?.id &&
      !window.confirm('Changing roles resets roadmap progress and readiness history. Continue?')) return;
    if (!selectedRole || !selectedStack || !selectedExp || !selectedTime) return;
    setLoading(true);

    try {
      const onboardingData = {
        careerGoal: goal,
        targetRole: selectedRole.id,
        techStack: selectedStack.id,
        customTechnologies: selectedStack.id === 'custom' ? customTech : [],
        experienceLevel: selectedExp.id,
        dailyTime: selectedTime.id
      };

      await apiClient.put('/users/me/onboarding', onboardingData);

      const userStr = localStorage.getItem('user');
      if (userStr) {
        const user = JSON.parse(userStr);
        Object.assign(user, onboardingData);
        localStorage.setItem('user', JSON.stringify(user));
      }

      toast.success("Profile configured! Let's go 🚀");
      const next = destination(new URLSearchParams(window.location.search).get('next'));
      navigate(afterLogin('candidate', next === '/onboarding' ? '' : next, false, readDraft()), { replace: true });
    } catch (err) {
      console.error("Failed to complete onboarding:", err);
      toast.error(err.response?.data?.message || "Failed to save profile");
      setLoading(false);
    }
  };

  React.useEffect(() => {
    window.scrollTo(0,0);
    document.querySelector('[data-onboarding] h1')?.focus({preventScroll:true});
  },[step]);
  return (
    <main data-onboarding className="setupFlow">
      <div className="setupShell">
        <header><Brand/><Theme/></header>
        <div className="setupGrid">
          <aside>
            <p aria-live="polite">Step {step} of 4</p>
            <h2>Your career plan</h2>
            <ol>{['Career track','Technical stack','Starting point','Study time'].map((label,i)=>
              <li key={label} aria-current={step===i+1?'step':undefined}>
                <button disabled={i+1>=step} onClick={()=>setStep(i+1)}>
                  <span>{i+1<step?'✓':i+1}</span>
                  <strong>{label}<small>{[selectedRole,selectedStack,selectedExp,selectedTime][i]?.title}</small></strong>
                </button>
              </li>)}</ol>
          </aside>
          <section>
        {/* STEP 1: ROLE */}
        {step === 1 && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="text-center mb-12">
              <h1 tabIndex="-1" className="text-4xl font-extrabold mb-3">What brings you here?</h1>
              <label className="intent">Your main goal
                <select value={goal} onChange={e=>{
                  if (e.target.value==='hire') navigate('/access');
                  else setGoal(e.target.value);
                }}>
                  <option value="learn">Learn and build my career</option>
                  <option value="apply">Apply for jobs</option>
                  <option value="switch">Switch careers</option>
                  <option value="improve">Improve technical skills</option>
                  <option value="hire">Recruit developers · request access</option>
                </select>
              </label>
              <a className="block text-teal-300 underline mb-4" href="/access">Recruiter access and invitations</a>
              <p className="text-gray-400 text-lg">Choose the role you want to work toward.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
              {ROLES.map((role) => (
                <button type="button" aria-pressed={selectedRole?.id === role.id}
                  key={role.id}
                  onClick={() => setSelectedRole(role)}
                  className={`relative cursor-pointer rounded-2xl p-6 border transition-all duration-300 group
                    ${selectedRole?.id === role.id
                      ? 'bg-gray-800 border-indigo-500 shadow-[0_0_30px_rgba(99,102,241,0.15)]'
                      : 'bg-gray-900 border-gray-800 hover:border-gray-600'}`}
                >
                  <div className={`absolute top-0 left-0 right-0 h-1 rounded-t-2xl bg-gradient-to-r ${role.color} opacity-0 group-hover:opacity-100 transition-opacity ${selectedRole?.id === role.id ? 'opacity-100' : ''}`}></div>
                  <div className="mt-4 mb-4 p-3 bg-gray-950 rounded-xl inline-block">{role.icon}</div>
                  <h2 className="text-xl font-bold mb-2">{role.title}</h2>
                  <p className="text-sm text-gray-400 leading-relaxed">{role.description}</p>
                </button>
              ))}
            </div>
            <div className="flex justify-center">
              <button
                disabled={!selectedRole}
                onClick={() => {
                  posthog.capture('onboarding_step_completed', { step: 1, step_name: 'target_role', target_role: selectedRole.id });
                  setStep(2);
                }}
                className="px-10 py-4 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl flex items-center space-x-2 disabled:opacity-50 transition-all active:scale-95"
              >
                <span>Continue to Stack</span>
                <ArrowRight size={20} />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: STACK */}
        {step === 2 && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="text-center mb-12">
              <h1 tabIndex="-1" className="text-4xl font-extrabold mb-3">Your Technical Stack</h1>
              <p className="text-gray-400 text-lg">Based on your choice, we will personalize your career path.</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
              {STACKS.map((stack) => (
                <button type="button" aria-pressed={selectedStack?.id === stack.id}
                  key={stack.id}
                  onClick={() => setSelectedStack(stack)}
                  className={`cursor-pointer rounded-xl p-5 border flex items-center space-x-4 transition-all
                    ${selectedStack?.id === stack.id
                      ? 'bg-indigo-900/20 border-indigo-500 shadow-lg'
                      : 'bg-gray-900 border-gray-800 hover:border-gray-700'}`}
                >
                  <div className="p-2 bg-gray-800 rounded-lg">{stack.icon}</div>
                  <div>
                    <h2 className="font-bold">{stack.title}</h2>
                    <p className="text-xs text-gray-400">{stack.desc}</p>
                  </div>
                </button>
              ))}
            </div>

            {selectedStack?.id === 'custom' && (
              <div className="bg-gray-900/50 p-6 rounded-2xl border border-gray-800 mb-12 animate-in fade-in zoom-in-95 duration-300">
                <p className="text-sm font-semibold text-gray-400 mb-4 uppercase tracking-wider">Select your technologies:</p>
                <div className="flex flex-wrap gap-3">
                  {TECH_OPTIONS.map(tech => (
                    <button
                      key={tech} aria-pressed={customTech.includes(tech)}
                      onClick={() => toggleTech(tech)}
                      className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center space-x-2
                        ${customTech.includes(tech)
                          ? 'bg-indigo-600 text-white'
                          : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}
                    >
                      {customTech.includes(tech) && <Check size={14} />}
                      <span>{tech}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-3 justify-center mt-8">
              <button onClick={() => setStep(1)} className="px-8 py-4 bg-gray-800 hover:bg-gray-700 text-white font-bold rounded-xl transition-all">Back</button>
              <button
                disabled={!selectedStack || (selectedStack.id === 'custom' && customTech.length === 0)}
                onClick={() => {
                  posthog.capture('onboarding_step_completed', { step: 2, step_name: 'target_stack', target_stack: selectedStack.id });
                  setStep(3);
                }}
                className="px-10 py-4 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl flex items-center space-x-2 disabled:opacity-50 transition-all active:scale-95"
              >
                <span>Continue to Experience</span>
                <ArrowRight size={20} />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: EXPERIENCE */}
        {step === 3 && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="text-center mb-12">
              <h1 tabIndex="-1" className="text-4xl font-extrabold mb-3">Your Starting Point</h1>
              <p className="text-gray-400 text-lg">Be honest—it helps us set realistic target scores.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
              {EXPERIENCE_LEVELS.map((exp) => (
                <button type="button" aria-pressed={selectedExp?.id === exp.id}
                  key={exp.id}
                  onClick={() => setSelectedExp(exp)}
                  className={`cursor-pointer rounded-2xl p-8 border text-center transition-all
                    ${selectedExp?.id === exp.id
                      ? 'bg-gray-800 border-indigo-500 shadow-xl'
                      : 'bg-gray-900 border-gray-800 hover:border-gray-700'}`}
                >
                  <h2 className="text-xl font-bold mb-2">{exp.title}</h2>
                  <p className="text-sm text-gray-400">{exp.desc}</p>
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-3 justify-center">
              <button onClick={() => setStep(2)} className="px-8 py-4 bg-gray-800 hover:bg-gray-700 text-white font-bold rounded-xl transition-all">Back</button>
              <button
                disabled={!selectedExp}
                onClick={() => {
                  posthog.capture('onboarding_step_completed', { step: 3, step_name: 'experience_level', experience_level: selectedExp.id });
                  setStep(4);
                }}
                className="px-10 py-4 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl flex items-center space-x-2 disabled:opacity-50 transition-all active:scale-95"
              >
                <span>Final Step</span>
                <ArrowRight size={20} />
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: TIME & SUMMARY */}
        {step === 4 && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="text-center mb-10">
              <h1 tabIndex="-1" className="text-4xl font-extrabold mb-3">Daily Commitment</h1>
              <p className="text-gray-400 text-lg">How much time can you realistically invest every day?</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 mb-12">
              {TIME_OPTIONS.map((time) => (
                <button type="button" aria-pressed={selectedTime?.id === time.id}
                  key={time.id}
                  onClick={() => setSelectedTime(time)}
                  className={`cursor-pointer rounded-2xl p-6 border text-center transition-all
                    ${selectedTime?.id === time.id
                      ? 'bg-indigo-900/20 border-indigo-500 shadow-lg'
                      : 'bg-gray-900 border-gray-800 hover:border-gray-700'}`}
                >
                  <h2 className="text-lg font-bold mb-1">{time.title}</h2>
                  <p className="text-xs text-gray-500">{time.desc}</p>
                </button>
              ))}
            </div>

            {/* Summary Card */}
            {selectedTime && (
              <div className="bg-gradient-to-br from-indigo-900/40 to-blue-900/40 border border-indigo-500/30 rounded-2xl p-6 mb-12 animate-in fade-in zoom-in-95 duration-500">
                <div className="flex items-center space-x-3 mb-4">
                  <div className="p-2 bg-indigo-500 rounded-lg"><Check size={20} className="text-white" /></div>
                  <h2 className="text-lg font-bold">Ready to Start</h2>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <p className="text-[10px] uppercase font-bold text-indigo-400 mb-1">Target Track</p>
                    <p className="text-sm font-medium">{selectedRole?.title}</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase font-bold text-indigo-400 mb-1">Preferred Stack</p>
                    <p className="text-sm font-medium">{selectedStack?.title}</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase font-bold text-indigo-400 mb-1">Experience</p>
                    <p className="text-sm font-medium">{selectedExp?.title}</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase font-bold text-indigo-400 mb-1">Daily Goal</p>
                    <p className="text-sm font-medium">{selectedTime?.title}</p>
                  </div>
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-3 justify-center">
              <button onClick={() => setStep(3)} className="px-8 py-4 bg-gray-800 hover:bg-gray-700 text-white font-bold rounded-xl transition-all">Back</button>
              <button
                disabled={!selectedTime || loading}
                onClick={handleComplete}
                className="px-6 py-4 bg-white text-gray-950 font-bold rounded-xl text-lg flex items-center space-x-3 hover:bg-gray-200 transition-all active:scale-95 shadow-xl shadow-white/5 disabled:opacity-50"
              >
                {loading ? <Loader2 className="animate-spin" /> : <span>Start Your Journey</span>}
                {!loading && <ArrowRight />}
              </button>
            </div>
          </div>
        )}

          </section>
        </div>
      </div>
    </main>
  );
};

export default Onboarding;
