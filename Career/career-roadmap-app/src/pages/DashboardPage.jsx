import { useState, useEffect } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import TopHeader from '../components/layout/TopHeader';
import QuickStats from '../components/dashboard/QuickStats';
import ReadinessGauge from '../components/dashboard/ReadinessGauge';
import CareerGoalCard from '../components/dashboard/CareerGoalCard';
import SkillGapSummary from '../components/dashboard/SkillGapSummary';
import ProgressChart from '../components/dashboard/ProgressChart';
import { getCareerProfile, getReadiness, getProgress, getUserSkills } from '../api/careerApi';
import StatusBanner from '../components/StatusBanner';
import NextActionCard from '../components/NextActionCard';
import { Rocket, ArrowRight, CheckCircle, Target } from 'lucide-react';

export default function DashboardPage() {
  const { setSidebarOpen } = useOutletContext();
  const [profile, setProfile] = useState(null);
  const [readiness, setReadiness] = useState(null);
  const [progress, setProgress] = useState(null);
  const [skills, setSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [hasProfile, setHasProfile] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const [profileRes, skillsRes] = await Promise.allSettled([
          getCareerProfile(),
          getUserSkills(),
        ]);

        if (profileRes.status === 'fulfilled' && profileRes.value.data) {
          setProfile(profileRes.value.data);
          setHasProfile(!!profileRes.value.data.targetRoleId);

          const [readinessRes, progressRes] = await Promise.allSettled([
            getReadiness().catch((err) => {
              if (err.response?.status === 400 || err.response?.status === 404) return { data: null };
              throw err;
            }),
            getProgress(),
          ]);

          if (readinessRes.status === 'fulfilled' && readinessRes.value?.data) setReadiness(readinessRes.value.data);
          if (progressRes.status === 'fulfilled') setProgress(progressRes.value.data);
        } else {
          setHasProfile(false);
        }

        if (skillsRes.status === 'fulfilled') {
          const sd = skillsRes.value.data;
          setSkills(Array.isArray(sd) ? sd : sd.skills || []);
        }
      } catch (err) {
        setError('We couldn\'t load your dashboard. Please check your connection and refresh the page.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const readinessScore = readiness?.readiness?.overall ?? 0;
  const gaps = readiness?.skillGaps || [];
  const progressHistory = progress?.progressHistory || [];
  const phases = progress?.roadmap?.phases || [];
  const activePhase = phases.find((p) => p.status === 'active' || p.status === 'in_progress');
  const allMilestones = phases.flatMap((p) => p.milestones || []);
  const completedMilestones = allMilestones.filter((m) => m.completed).length;

  return (
    <>
      <TopHeader title="Career Dashboard" onMenuClick={() => setSidebarOpen(true)} />
      <div className="container">
        {loading ? (
          <div className="loading-center"><div className="spinner" /></div>
        ) : error ? (
          <div className="alert alert-error">{error}</div>
        ) : !hasProfile ? (
          <div className="welcome-card card">
            <div className="welcome-card-content">
              <div className="welcome-icon">
                <Rocket size={40} />
              </div>
              <h2>Welcome to Career Roadmap</h2>
              <p>Start with Career Analysis first to set up your profile, then come back here to build your roadmap.</p>
              <a href={(import.meta.env.VITE_SKILL_APP_URL || 'http://localhost:3000') + '/dashboard'} className="btn btn-primary" style={{ marginTop: 16 }}>
                Start with Career Analysis <ArrowRight size={16} />
              </a>
            </div>
          </div>
        ) : (
          <>
            <div className="page-header">
              <h1>Career Dashboard</h1>
              <p className="page-subtitle">Continue building — your roadmap progress</p>
            </div>

            <StatusBanner data={{
              readinessScore,
              skillGaps: gaps,
              roadmapPhases: phases,
              resumeScore: profile?.finalResumeScore ?? profile?.resumeQualityComposite ?? null,
              userSkills: skills,
              hasProfile: true,
              completionPercentage: profile?.completionPercentage ?? null,
            }} />

            <NextActionCard
              data={{
                hasProfile: true,
                readinessScore,
                skillGaps: gaps,
                roadmapPhases: phases,
                resumeScore: profile?.finalResumeScore ?? profile?.resumeQualityComposite ?? null,
                userSkills: skills,
                hasResumeEval: !!(profile?.finalResumeScore || profile?.resumeQualityComposite),
              }}
              currentApp="career"
            />

            <QuickStats
              readinessScore={readinessScore}
              skillsCount={skills.length}
              milestonesCompleted={completedMilestones}
              milestonesTotal={allMilestones.length}
              currentPhase={activePhase?.name || activePhase?.title || ''}
            />

            <div className="grid-2" style={{ marginTop: 20 }}>
              <div className="card gauge-card">
                <div className="card-title">Readiness Score</div>
                <div className="gauge-card-center">
                  <ReadinessGauge score={readinessScore} />
                </div>
              </div>
              <CareerGoalCard profile={profile} />
            </div>

            <div className="grid-2" style={{ marginTop: 4 }}>
              <SkillGapSummary gaps={gaps} />
              <ProgressChart history={progressHistory} />
            </div>

            {(() => {
              const activePhaseData = phases.find((p) => p.status === 'active');
              if (!activePhaseData) {
                const allDone = phases.length > 0 && phases.every((p) => p.status === 'completed');
                if (allDone) {
                  return (
                    <div className="card" style={{ textAlign: 'center', padding: '32px 24px', background: 'linear-gradient(135deg, #ECFDF5, #F0FDF4)' }}>
                      <CheckCircle size={32} style={{ color: '#22C55E', marginBottom: 8 }} />
                      <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: 4 }}>Congratulations!</h3>
                      <p style={{ color: 'var(--muted)', fontSize: '0.88rem' }}>You've completed your entire roadmap. You're job ready!</p>
                    </div>
                  );
                }
                return null;
              }
              const nextMilestone = activePhaseData.milestones.find((m) => !m.completed);
              if (!nextMilestone) return null;
              return (
                <div className="card" style={{ padding: '20px 24px' }}>
                  <div className="card-title">Next Step</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 8 }}>
                    <div style={{ width: 36, height: 36, borderRadius: '50%', background: '#EEF2FF', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <Target size={18} style={{ color: '#4F46E5' }} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>{nextMilestone.title}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--muted)', marginTop: 2 }}>{activePhaseData.name} — {activePhaseData.duration}</div>
                    </div>
                    <Link to="/roadmap" className="btn btn-primary btn-sm" style={{ fontSize: '0.8rem', flexShrink: 0 }}>
                      View Roadmap <ArrowRight size={14} />
                    </Link>
                  </div>
                </div>
              );
            })()}
          </>
        )}
      </div>
    </>
  );
}
