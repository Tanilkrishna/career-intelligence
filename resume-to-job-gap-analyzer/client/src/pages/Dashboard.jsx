import { useState, useEffect, useMemo, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../hooks/useAuth';
import OnboardingModal from '../components/OnboardingModal';
import StatusBanner from '../components/StatusBanner';
import NextActionCard from '../components/NextActionCard';
import { getScoreColor } from '../utils/helpers';
import {
  ChevronRight,
  ChevronDown,
  ClipboardList,
  GraduationCap,
  Inbox,
  Building2,
  Globe,
  Search,
} from 'lucide-react';

function CircularProgress({ value }) {
  const r = 22;
  const circumference = 2 * Math.PI * r;
  const offset = circumference - (value / 100) * circumference;

  return (
    <div className="circular-progress">
      <svg viewBox="0 0 56 56">
        <circle className="circular-progress-bg" cx="28" cy="28" r={r} />
        <circle
          className="circular-progress-fill"
          cx="28"
          cy="28"
          r={r}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <div className="circular-progress-text">{value}%</div>
    </div>
  );
}

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [userSkills, setUserSkills] = useState([]);
  const [jobRoles, setJobRoles] = useState([]);
  const [analysis, setAnalysis] = useState(null);
  const [loadingSkills, setLoadingSkills] = useState(true);
  const [loadingRoles, setLoadingRoles] = useState(true);
  const [analyzingGap, setAnalyzingGap] = useState(false);
  const [analyzingRoleId, setAnalyzingRoleId] = useState(null);
  const [error, setError] = useState('');
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [hasViewedGap, setHasViewedGap] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [skillsRes, rolesRes] = await Promise.all([
          api.get('/skills/user'),
          api.get('/gap-analysis/roles'),
        ]);
        setUserSkills(skillsRes.data);
        setJobRoles(rolesRes.data);
      } catch (err) {
        setError('We couldn\'t load your dashboard. Please check your connection and refresh the page.');
      } finally {
        setLoadingSkills(false);
        setLoadingRoles(false);
      }
    };
    fetchData();
  }, []);

  useEffect(() => {
    if (!user?.id) return;
    const onboardingKey = `onboarding_completed_${user.id}`;
    const viewedGapKey = `gap_viewed_${user.id}`;
    setShowOnboarding(localStorage.getItem(onboardingKey) !== 'true');
    setHasViewedGap(localStorage.getItem(viewedGapKey) === 'true');
  }, [user?.id]);

  const completeOnboarding = (goToSkills = false) => {
    if (user?.id) {
      localStorage.setItem(`onboarding_completed_${user.id}`, 'true');
    }
    setShowOnboarding(false);
    if (goToSkills) navigate('/skills');
  };

  const handleAnalyze = useCallback(async (roleId) => {
    if (!roleId) return;
    setAnalyzingGap(true);
    setAnalyzingRoleId(roleId);
    setAnalysis(null);
    setError('');
    try {
      const res = await api.get(`/gap-analysis/${roleId}`);
      setAnalysis(res.data);
      sessionStorage.setItem('gapAnalysisResults', JSON.stringify(res.data));
      if (user?.id) {
        localStorage.setItem(`gap_viewed_${user.id}`, 'true');
      }
      setHasViewedGap(true);
    } catch (err) {
      setError('Gap analysis failed. Please try again.');
    } finally {
      setAnalyzingGap(false);
      setAnalyzingRoleId(null);
    }
  }, [user?.id]);

  const handleViewResults = () => {
    if (analysis) {
      sessionStorage.setItem('gapAnalysisResults', JSON.stringify(analysis));
      navigate('/results');
    }
  };

  const hasSkills = userSkills.length > 0;
  const verifiedCount = userSkills.filter(
    (us) => us.verifiedLevel && us.verifiedLevel !== 'unverified'
  ).length;
  const hasVerifiedTest = verifiedCount > 0;
  const profileCompletion =
    (hasSkills ? 30 : 0) + (hasVerifiedTest ? 40 : 0) + (hasViewedGap ? 30 : 0);

  const displayName = user?.email ? user.email.split('@')[0] : 'there';

  const nextAction = useMemo(() => {
    if (!hasSkills) {
      return {
        title: 'Profile Your Skills',
        description: 'Add your professional skills to build an accurate profile for job gap analysis.',
        cta: 'Update Skills',
        onClick: () => navigate('/skills'),
      };
    }
    if (!hasVerifiedTest) {
      const firstSkillId = userSkills.find((us) => us.skillId?._id)?.skillId?._id;
      return {
        title: 'Verify Your Expertise',
        description: 'Take a short assessment to validate your claimed levels. Retakes are always available.',
        cta: 'Start Assessment',
        onClick: () => navigate(firstSkillId ? `/test/${firstSkillId}` : '/skills'),
      };
    }
    return {
      title: 'Profile Your Skills',
      description: 'Compare your skills against job requirements and get personalized recommendations.',
      cta: 'Run Analysis',
      onClick: () => handleAnalyze(jobRoles[0]?._id),
    };
  }, [hasSkills, hasVerifiedTest, userSkills, jobRoles, navigate, handleAnalyze]);

  const firstTestLink = userSkills.find((us) => us.skillId?._id)?.skillId?._id;

  const gapColors = ['#2DD4BF', '#FBBF24', '#F97316'];
  const gapLabels = ['On Track', 'Needs Work', 'Behind'];
  const dotColors = ['#2DD4BF', '#FBBF24', '#3B82F6'];

  return (
    <>
      <OnboardingModal
        isOpen={showOnboarding}
        onDismiss={() => completeOnboarding(false)}
        onStart={() => completeOnboarding(true)}
      />

      <div className="container">
        <div className="dashboard-welcome">
          <h1>Welcome back, {displayName}!</h1>
          <p>Your current status — here's what to do next.</p>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <StatusBanner data={{
          readinessScore: analysis?.readinessScore ?? null,
          skillGaps: analysis?.gaps || [],
          roadmapPhases: [],
          resumeScore: null,
          userSkills,
          hasProfile: true,
        }} />

        <section className="dashboard-stats">
          <div className="stat-card">
            <div className="stat-card-content">
              <div className="stat-card-top">
                Profile Completion <ChevronDown size={14} />
              </div>
              <div className="stat-value">{profileCompletion}<span style={{ fontSize: '1.2rem', fontWeight: 600 }}>%</span></div>
              <div className="stat-card-bottom">
                {profileCompletion < 100 ? 'Continue building' : 'Complete'}
              </div>
            </div>
            <CircularProgress value={profileCompletion} />
          </div>
          <div className="stat-card">
            <div className="stat-card-content">
              <div className="stat-card-top">
                Skills Declared <ChevronDown size={14} />
              </div>
              <div className="stat-value">{userSkills.length}</div>
              <div className="stat-card-bottom">completed</div>
            </div>
            <div className="stat-card-icon" style={{ background: '#EFF6FF', color: '#2563EB' }}>
              <GraduationCap size={24} />
            </div>
          </div>
        </section>

        <NextActionCard
          data={{
            hasProfile: true,
            readinessScore: analysis?.readinessScore ?? null,
            skillGaps: analysis?.gaps || [],
            roadmapPhases: [],
            resumeScore: null,
            userSkills,
            hasResumeEval: false,
          }}
          currentApp="skill"
        />

        <section className="dashboard-actions">
          <div className="action-card">
            <div className="action-card-header">
              <div
                className="action-card-icon"
                style={{ background: 'linear-gradient(135deg, #93C5FD, #3B82F6)', color: '#fff' }}
              >
                <ClipboardList size={22} />
              </div>
              <div className="action-card-title">
                Declare Your Skills <ChevronDown size={14} style={{ color: 'var(--muted)', marginLeft: 4 }} />
              </div>
            </div>
            <p className="action-card-desc">
              Add or update your professional skills to build an accurate profile for job gap analysis.
            </p>
            <Link to="/skills" className="btn btn-dark">
              {hasSkills ? 'Update Skills' : 'Declare Skills'} <ChevronDown size={14} />
            </Link>
          </div>

          <div className="action-card">
            <div className="action-card-header">
              <div
                className="action-card-icon"
                style={{ background: 'linear-gradient(135deg, #C4B5FD, #8B5CF6)', color: '#fff' }}
              >
                <GraduationCap size={22} />
              </div>
              <div className="action-card-title">
                Take Skill Tests <ChevronDown size={14} style={{ color: 'var(--muted)', marginLeft: 4 }} />
              </div>
            </div>
            <p className="action-card-desc">
              Take skill assessments to validate your proficiency level and identify areas for improvement.
            </p>
            <Link
              to={firstTestLink ? `/test/${firstTestLink}` : '/skills'}
              className="btn btn-dark"
            >
              Take Test <ChevronDown size={14} />
            </Link>
          </div>

          <div className="action-card">
            <div className="action-card-header">
              <div
                className="action-card-icon"
                style={{ background: 'linear-gradient(135deg, #FDBA74, #F97316)', color: '#fff' }}
              >
                <Search size={22} />
              </div>
              <div className="action-card-title">
                Analyze Job Fit <ChevronDown size={14} style={{ color: 'var(--muted)', marginLeft: 4 }} />
              </div>
            </div>
            <p className="action-card-desc">
              Compare your skills against job requirements to discover gaps and get personalized recommendations.
            </p>
            <button
              className="btn btn-dark"
              onClick={() => handleAnalyze(jobRoles[0]?._id)}
              disabled={analyzingGap || loadingRoles || jobRoles.length === 0}
            >
              {analyzingGap ? 'Analyzing...' : 'Run Analysis'} <ChevronDown size={14} />
            </button>
          </div>
        </section>

        <section className="mb-2">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text)' }}>
              Recent Gap Analysis
            </h2>
            <span style={{ color: '#2DD4BF', fontSize: '0.7rem' }}>&#9670;</span>
          </div>

          {analysis ? (
            <div className="card">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Building2 size={20} style={{ color: 'var(--muted)' }} />
                  <span style={{ fontWeight: 700, fontSize: '1.1rem' }}>
                    {analysis.roleName || 'Full Stack Developer'}
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <Globe size={16} style={{ color: 'var(--muted)' }} />
                    <span style={{ fontWeight: 700, fontSize: '0.95rem' }}>
                      {Math.round(analysis.readinessScore)}%
                    </span>
                  </div>
                  <span style={{
                    fontSize: '0.78rem',
                    padding: '3px 10px',
                    borderRadius: '999px',
                    background: '#F1F5F9',
                    color: 'var(--muted)',
                    fontWeight: 500,
                  }}>
                    Assessed coverage
                  </span>
                </div>
              </div>

              {analysis.gaps && analysis.gaps.length > 0 && (
                <div>
                  {analysis.gaps.slice(0, 3).map((item, idx) => {
                    const barColor = item.met ? gapColors[0] : gapColors[Math.min(idx, 2)];
                    const label = item.currentLevel === 'none' ? 'Unverified' : item.met ? gapLabels[0] : gapLabels[Math.min(idx + 1, 2)];
                    const labelColor = item.met ? '#2DD4BF' : (idx === 0 ? '#FBBF24' : '#F97316');
                    const dot = item.met ? dotColors[0] : dotColors[Math.min(idx, 2)];

                    return (
                      <div key={idx} style={{
                        display: 'grid',
                        gridTemplateColumns: '24px 100px 80px 1fr',
                        alignItems: 'center',
                        gap: 10,
                        padding: '10px 0',
                        borderBottom: idx < 2 ? '1px solid var(--line)' : 'none',
                      }}>
                        <span style={{
                          width: 10,
                          height: 10,
                          borderRadius: '50%',
                          background: dot,
                          display: 'inline-block',
                        }} />
                        <span style={{ fontWeight: 500, fontSize: '0.92rem' }}>
                          {item.skillName}
                        </span>
                        <span style={{ fontWeight: 600, fontSize: '0.82rem', color: labelColor }}>
                          {label}
                        </span>
                        <div className="progress-bar-container" style={{ height: 10 }}>
                          <div className="progress-bar-fill" style={{
                            width: `${Math.round((({ none: 0, beginner: 33, intermediate: 66, advanced: 100 })[item.currentLevel] || 0))}%`,
                            background: barColor,
                          }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}>
                <button className="btn btn-orange" onClick={handleViewResults}>
                  View Full Results
                </button>
              </div>
            </div>
          ) : (
            <div className="card snapshot-empty">
              <Inbox size={40} />
              <p>No gap analysis run yet. Use the action cards above to get started.</p>
              {jobRoles.length > 0 && (
                <button
                  className="btn btn-dark mt-2"
                  onClick={() => handleAnalyze(jobRoles[0]?._id)}
                  disabled={analyzingGap}
                >
                  {analyzingGap ? 'Analyzing...' : 'Run First Analysis'}
                </button>
              )}
            </div>
          )}
        </section>
      </div>
    </>
  );
};

export default Dashboard;
