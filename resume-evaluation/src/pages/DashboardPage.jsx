import { useState, useEffect } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import TopHeader from '../components/TopHeader';
import ScoreGauge from '../components/ScoreGauge';
import ScoreBreakdown from '../components/ScoreBreakdown';
import IssuesList from '../components/IssuesList';
import { getLatestEvaluation } from '../services/resumeApi';
import { getScoreColor, getScoreDescription, formatDate } from '../utils/helpers';
import { FileText, ArrowRight, Upload, Search, Info } from 'lucide-react';
import StatusBanner from '../components/StatusBanner';
import NextActionCard from '../components/NextActionCard';

export default function DashboardPage() {
  const { setSidebarOpen } = useOutletContext();
  const [evalData, setEvalData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [hasEval, setHasEval] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const { data } = await getLatestEvaluation();
        setEvalData(data);
      } catch (err) {
        if (err.response?.status === 404) setHasEval(false);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  return (
    <>
      <TopHeader title="Resume Dashboard" onMenuClick={() => setSidebarOpen(true)} />
      <div className="container">
        {loading ? (
          <div className="loading-center"><div className="spinner" /></div>
        ) : !hasEval ? (
          <div className="welcome-card card">
            <div className="welcome-card-content">
              <div className="welcome-icon"><FileText size={32} /></div>
              <h2>Welcome to Resume Evaluation</h2>
              <p>Start with Career Analysis first to build your profile, then come back here to evaluate your resume.</p>
              <a href={(import.meta.env.VITE_SKILL_APP_URL || 'http://localhost:3000') + '/dashboard'} className="btn btn-primary" style={{ marginTop: 8 }}>Start with Career Analysis <ArrowRight size={16} /></a>
            </div>
          </div>
        ) : (
          <>
            <StatusBanner data={{
              readinessScore: null,
              skillGaps: [],
              roadmapPhases: [],
              resumeScore: evalData.scores.finalScore || evalData.scores.overallScore || null,
              userSkills: [],
              hasProfile: true,
            }} />

            <NextActionCard
              data={{
                hasProfile: true,
                readinessScore: null,
                skillGaps: [],
                roadmapPhases: [],
                resumeScore: evalData.scores.finalScore || evalData.scores.overallScore || null,
                userSkills: [],
                hasResumeEval: true,
              }}
              currentApp="resume"
            />

            {evalData.contentUnchanged && (
              <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 16px', background: '#EFF6FF', border: '1px solid #3B82F6', marginBottom: 12 }}>
                <Info size={16} style={{ color: '#2563EB', flexShrink: 0 }} />
                <span style={{ fontSize: '0.85rem', color: '#1E40AF' }}>No content changes detected since your last evaluation. Upload a revised resume to see updated scores.</span>
              </div>
            )}
            <p style={{ fontSize: '0.85rem', color: 'var(--muted)', marginBottom: 16 }}>
              {evalData.fileName && <span style={{ fontWeight: 600, color: 'var(--text)' }}>{evalData.fileName} — </span>}
              {evalData.evaluatedAt ? `Last evaluated: ${formatDate(evalData.evaluatedAt)}` : ''}
            </p>
            <div className="grid-2">
              <div className="card gauge-card">
                <div className="card-title" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span>Overall Score</span>
                  <Link to="/evaluate" className="btn btn-secondary btn-sm" style={{ fontSize: '0.78rem' }}><Upload size={14} /> Re-upload Resume</Link>
                </div>
                <div className="gauge-card-center"><ScoreGauge score={evalData.scores.finalScore || evalData.scores.overallScore} /></div>
                <div className="landing-preview-stats" style={{ flexDirection: 'row', justifyContent: 'center', gap: 24, marginTop: 8 }}>
                  <div className="landing-preview-stat" style={{ alignItems: 'center' }}>
                    <span className="landing-preview-stat-value" style={{ color: getScoreColor(evalData.scores.atsScore), fontSize: '1.1rem' }}>{evalData.scores.atsScore}</span>
                    <span className="landing-preview-stat-label">ATS</span>
                  </div>
                  <div className="landing-preview-stat" style={{ alignItems: 'center' }}>
                    <span className="landing-preview-stat-value" style={{ color: getScoreColor(evalData.scores.sectionScore || evalData.scores.structureScore), fontSize: '1.1rem' }}>{evalData.scores.sectionScore || evalData.scores.structureScore}</span>
                    <span className="landing-preview-stat-label">Structure</span>
                  </div>
                  <div className="landing-preview-stat" style={{ alignItems: 'center' }}>
                    <span className="landing-preview-stat-value" style={{ color: getScoreColor(evalData.scores.skillMatchScore || evalData.scores.keywordScore), fontSize: '1.1rem' }}>{evalData.scores.skillMatchScore || evalData.scores.keywordScore}</span>
                    <span className="landing-preview-stat-label">Keywords</span>
                  </div>
                  <div className="landing-preview-stat" style={{ alignItems: 'center' }}>
                    <span className="landing-preview-stat-value" style={{ color: getScoreColor(evalData.scores.experienceScore), fontSize: '1.1rem' }}>{evalData.scores.experienceScore}</span>
                    <span className="landing-preview-stat-label">Experience</span>
                  </div>
                </div>
              </div>
              <ScoreBreakdown scores={evalData.scores} scoreExplanations={evalData.scoreExplanations} />
            </div>

            {(() => {
              const score = evalData.scores.finalScore || evalData.scores.overallScore;
              const interp = evalData.interpretation;
              const label = interp?.label || (score >= 81 ? 'Excellent' : score >= 61 ? 'Strong' : score >= 31 ? 'Improving' : 'Weak');
              const desc = interp?.description || getScoreDescription(score);
              const labelColor = score >= 81 ? '#22C55E' : score >= 61 ? '#F59E0B' : score >= 31 ? '#F97316' : '#EF4444';
              return (
                <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '16px 20px' }}>
                  <div style={{ width: 48, height: 48, borderRadius: '50%', background: `${labelColor}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <span style={{ fontSize: '1.3rem', fontWeight: 800, color: labelColor }}>{score}</span>
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '1rem', color: labelColor }}>{label}</div>
                    <div style={{ fontSize: '0.85rem', color: 'var(--muted)', marginTop: 2 }}>{desc}</div>
                  </div>
                </div>
              );
            })()}

            <IssuesList issues={evalData.issues} />
            {evalData.improvementSuggestions?.length > 0 && (
              <div className="card">
                <div className="card-title">Top Improvement Areas</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '8px 0' }}>
                  {evalData.improvementSuggestions.map((suggestion, idx) => (
                    <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, padding: '8px 12px', background: 'var(--surface)', borderRadius: 'var(--radius-sm)', fontSize: '0.88rem' }}>
                      <span style={{ color: 'var(--primary)', fontWeight: 700 }}>{idx + 1}.</span>
                      <span>{suggestion}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {evalData.detectedSkills?.length > 0 && (
              <div className="card">
                <div className="card-title" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span>Skills Detected from Resume</span>
                  <a href={import.meta.env.VITE_SKILL_APP_URL || 'http://localhost:3000'} className="btn btn-primary btn-sm" style={{ fontSize: '0.78rem' }}>
                    <Search size={14} /> Analyze Skill Gaps
                  </a>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, padding: '8px 0' }}>
                  {evalData.detectedSkills.map((skill, idx) => (
                    <span key={idx} style={{ padding: '4px 10px', background: 'var(--surface)', borderRadius: 'var(--radius-sm)', fontSize: '0.82rem', fontWeight: 500, border: '1px solid var(--border)' }}>{skill}</span>
                  ))}
                </div>
              </div>
            )}

            {(() => {
              const score = evalData.scores.finalScore || evalData.scores.overallScore;
              const dims = [
                { key: 'sectionScore', label: 'Structure' },
                { key: 'atsScore', label: 'ATS Friendliness' },
                { key: 'skillMatchScore', label: 'Keyword Match' },
                { key: 'experienceScore', label: 'Experience Quality' },
                { key: 'impactScore', label: 'Quantification' },
                { key: 'projectScore', label: 'Project Quality' },
                { key: 'consistencyScore', label: 'Consistency' },
              ].sort((a, b) => (evalData.scores[a.key] || 0) - (evalData.scores[b.key] || 0));
              const weakest = dims[0];

              let title, message, primaryAction;
              if (score < 50) {
                title = 'Focus on Critical Issues First';
                message = `Your weakest area is ${weakest.label} (${evalData.scores[weakest.key]}/100). Fix the critical issues above, then re-upload your resume to see your score improve.`;
                primaryAction = <Link to="/evaluate" className="btn btn-primary"><Upload size={16} /> Re-upload Resume</Link>;
              } else if (score < 80) {
                title = `Improve Your ${weakest.label}`;
                message = `At ${score}/100, your resume is solid but has room to grow. Your weakest area is ${weakest.label} (${evalData.scores[weakest.key]}/100). Improve it and re-evaluate.`;
                primaryAction = <Link to="/evaluate" className="btn btn-primary"><Upload size={16} /> Re-upload Resume</Link>;
              } else {
                title = 'Your Resume Is Strong!';
                message = `At ${score}/100, your resume is well-optimized. Take the next step — analyze your skill gaps and build a career roadmap.`;
                primaryAction = <a href={import.meta.env.VITE_SKILL_APP_URL || 'http://localhost:3000'} className="btn btn-primary">Analyze Skill Gaps <ArrowRight size={16} /></a>;
              }

              return (
                <div className="card" style={{ textAlign: 'center', padding: '32px 24px', background: 'linear-gradient(135deg, #EEF2FF, #F8FAFC)' }}>
                  <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: 6 }}>{title}</h3>
                  <p style={{ color: 'var(--muted)', fontSize: '0.88rem', marginBottom: 16 }}>{message}</p>
                  <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
                    {primaryAction}
                    <a href={import.meta.env.VITE_CAREER_APP_URL || 'http://localhost:3001'} className="btn btn-secondary">Career Roadmap <ArrowRight size={16} /></a>
                  </div>
                </div>
              );
            })()}
            <div style={{ textAlign: 'center', marginTop: 8 }}>
              <Link to="/evaluate" className="btn btn-secondary"><Upload size={16} /> Re-upload Resume</Link>
            </div>
          </>
        )}
      </div>
    </>
  );
}
