import { useState, useEffect } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import TopHeader from '../components/layout/TopHeader';
import ReadinessGauge from '../components/dashboard/ReadinessGauge';
import ReadinessBreakdown from '../components/readiness/ReadinessBreakdown';
import SkillComparisonChart from '../components/readiness/SkillComparisonChart';
import ActionItems from '../components/readiness/ActionItems';
import ScoreExplanation from '../components/readiness/ScoreExplanation';
import { getReadiness } from '../api/careerApi';
import { ShieldCheck, ArrowRight } from 'lucide-react';

export default function ReadinessPage() {
  const { setSidebarOpen } = useOutletContext();
  const [readiness, setReadiness] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    getReadiness()
      .then((res) => setReadiness(res.data))
      .catch((err) => {
        if (err.response?.status === 400 || err.response?.status === 404) {
          setReadiness(null);
        } else {
          setError('We couldn\'t load your readiness data. Please check your connection and refresh the page.');
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const score = readiness?.readiness?.overall ?? 0;
  const breakdown = readiness?.readiness?.breakdown || null;
  const gaps = readiness?.skillGaps || [];
  const feedback = readiness?.aiInsights?.readinessFeedback || '';

  return (
    <>
      <TopHeader title="Job Readiness" onMenuClick={() => setSidebarOpen(true)} />
      <div className="container">
        {loading ? (
          <div className="loading-center"><div className="spinner" /></div>
        ) : error ? (
          <div className="alert alert-error">{error}</div>
        ) : !readiness ? (
          <div className="card">
            <div className="empty-state">
              <ShieldCheck size={48} style={{ color: 'var(--muted)' }} />
              <h2>No Readiness Data</h2>
              <p>Complete your career profile and skill assessments to see your job readiness score.</p>
              <Link to="/profile" className="btn btn-primary" style={{ marginTop: 16 }}>
                Set Up Career Profile <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="page-header">
              <h1>Job Readiness</h1>
              <p className="page-subtitle">Your readiness score: <strong>{Math.round(score)}%</strong></p>
            </div>

            <div className="card gauge-card" style={{ marginBottom: 16 }}>
              <div className="gauge-card-center">
                <ReadinessGauge score={score} size={200} />
              </div>
            </div>

            <ReadinessBreakdown breakdown={breakdown} />

            <SkillComparisonChart skills={gaps} />

            <ActionItems gaps={gaps} />

            <ScoreExplanation feedback={feedback} />
          </>
        )}
      </div>
    </>
  );
}
