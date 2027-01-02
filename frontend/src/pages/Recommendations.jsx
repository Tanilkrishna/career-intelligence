import { capture } from '../services/posthog.js';
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import apiClient from '../services/api/client';
import { useToast } from '../components/ToastProvider';
import { Sparkles, ArrowRight, Loader2, Target, Briefcase, Zap, Clock } from 'lucide-react';

const Recommendations = () => {
  const [recommendations, setRecommendations] = useState([]);
  const [term, search] = useState('');
  const [level,setLevel] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const toast = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    const fetchRecs = async () => {
      try {
        const res = await apiClient.get('/career/recommendations');
        setRecommendations(res.data.data);
      } catch (err) {
        setError(err.message || 'Failed to load recommendations');
      } finally {
        setLoading(false);
      }
    };
    fetchRecs();
  }, []);

  const handleStartProject = async (project) => {
    try {
      await apiClient.post('/career/projects/start', {
        title: project.title,
        description: project.description,
        difficulty: project.difficulty,
        skills: project.skills,
        requirements: project.requirements
      });
      toast.success(`Project "${project.title}" started! Check your dashboard.`);
      navigate('/dashboard');
    } catch (err) {
      toast.error("Failed to start project. Try again.");
    }
  };

  if (loading) return (
    <div className="flex h-full items-center justify-center">
      <span role="status" className="flex items-center gap-3"><Loader2 className="animate-spin"/> Finding projects for your role…</span>
    </div>
  );

  if (error) return <div role="alert">Could not load project suggestions. <button className="underline" onClick={()=>window.location.reload()}>Retry</button></div>;

  const visible = recommendations.filter(rec=>(!level||rec.difficulty===level) &&
    [rec.title,...(rec.matchedSkills||[])].some(text=>text?.toLowerCase().includes(term.toLowerCase().trim())));
  return (
    <div className="practiceShelf max-w-7xl mx-auto space-y-6 pb-20 animate-in fade-in duration-700">
      <div className="bg-gray-800/50 backdrop-blur-xl rounded-3xl p-8 border border-gray-700/50 shadow-2xl flex flex-col md:flex-row md:items-center justify-between gap-8">
        <div className="flex items-center space-x-6">
          <div className="p-4 bg-indigo-600 rounded-2xl shadow-lg shadow-indigo-900/40">
            <Sparkles className="text-white" size={32} />
          </div>
          <div>
            <h1 className="text-3xl font-semibold text-white mb-1">Practice projects</h1>
            <p className="text-gray-400 font-medium max-w-md">Projects ranked by the role requirements they address.</p>
          </div>
        </div>
        <div className="bg-gray-900/50 px-6 py-4 rounded-2xl border border-gray-700/50 flex flex-col items-center">
           <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-1">Matching projects</span>
           <span className="text-2xl font-black text-white italic">{recommendations.length}</span>
        </div>
      </div>

      {recommendations.length>0 && <input className="searchProject" type="search" value={term} onChange={e=>search(e.target.value)} placeholder="Filter projects by title or skill" aria-label="Filter practice projects"/>}
      {recommendations.length>0 && <div className="railSwitch" role="group" aria-label="Project difficulty">
        {['',...new Set(recommendations.map(rec=>rec.difficulty).filter(Boolean))].map(d=>
          <button key={d} aria-pressed={level===d} onClick={()=>setLevel(d)}>{d||'All levels'}</button>)}
      </div>}
      {recommendations.length === 0 ? (
        <div className="text-center text-gray-400 py-12 bg-gray-900/40 border border-gray-700 border-dashed rounded-3xl">
          No additional projects match your current gaps.
          <button className="block mx-auto mt-3 underline" onClick={()=>navigate('/dashboard/readiness')}>Review your skills</button>
        </div>
      ) : (
        <div className="projectGrid">
          {!visible.length && <p role="status">No projects found. <button className="underline" onClick={()=>{setLevel('');search('')}}>Clear filters</button></p>}
          {visible.map((rec, index) => (
            <div key={index} className="bg-gray-800 rounded-3xl p-8 border border-gray-700 shadow-2xl hover:border-indigo-500 transition-all flex flex-col h-full relative overflow-hidden group">
              {/* Identity Variation Badge */}
              <div className="absolute top-0 left-0 bg-indigo-600 text-white px-4 py-1.5 rounded-br-2xl text-[10px] font-black uppercase tracking-widest shadow-lg z-10">
                 {rec.learningStyle || 'Practice'}
              </div>

              <div className="flex justify-between items-start mb-6 mt-4">
                 <h2 className="text-2xl font-black text-white group-hover:text-indigo-400 transition-colors leading-tight">{rec.title}</h2>
                 <div className="text-right">
                    <span className="text-2xl font-black text-emerald-400">{rec.matchedSkills?.length}</span>
                    <p className="text-[10px] text-gray-500 uppercase font-black tracking-tighter">Matched gaps</p>
                 </div>
              </div>

              <div className="bg-indigo-900/20 p-4 rounded-2xl border border-indigo-500/20 mb-6">
                 <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-2">Why this project</p>
                 <p className="text-sm text-gray-200 leading-relaxed italic">
                    "{rec.whyRecommended}"
                 </p>
              </div>

              <div className="bg-indigo-950/20 p-4 rounded-2xl border border-indigo-500/20 mb-8">
                 <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-2">Project brief</p>
                 <p className="text-sm text-gray-300 leading-relaxed font-medium">
                    {rec.description}
                 </p>
              </div>

              {/* Outcomes Row */}
              <div className="grid grid-cols-2 gap-4 mb-8">
                 <div className="bg-gray-900/50 p-3 rounded-xl border border-gray-700/50">
                    <p className="text-[10px] text-gray-500 uppercase font-black mb-1">Skills to practice</p>
                    <p className="text-sm font-bold text-white italic">{rec.matchedSkills?.join(', ')}</p>
                 </div>
                 <div className="bg-gray-900/50 p-3 rounded-xl border border-gray-700/50">
                    <p className="text-[10px] text-gray-500 uppercase font-black mb-1">Difficulty</p>
                    <p className="text-sm font-bold text-white">{rec.difficulty}</p>
                 </div>
              </div>

              <button 
                onClick={() => {
                  capture('recommendation_engaged', { project_title: rec.title, difficulty: rec.difficulty });
                  handleStartProject(rec);
                }}
                className="mt-auto w-full py-5 bg-white text-gray-950 hover:bg-indigo-600 hover:text-white font-black rounded-2xl flex items-center justify-center space-x-3 transition-all active:scale-95 shadow-xl shadow-black/40 group/btn uppercase tracking-tighter"
              >
                <span>Start project</span>
                <ArrowRight size={20} className="group-hover/btn:translate-x-1 transition-transform" />
              </button>

            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Recommendations;
