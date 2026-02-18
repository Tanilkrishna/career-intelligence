import { useState, useEffect, useCallback } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import TopHeader from '../components/layout/TopHeader';
import ProgressTracker from '../components/progress/ProgressTracker';
import ProgressChart from '../components/dashboard/ProgressChart';
import ProgressHistory from '../components/progress/ProgressHistory';
import AchievementBadge from '../components/progress/AchievementBadge';
import { getProgress } from '../api/careerApi';
import { TrendingUp, ArrowRight } from 'lucide-react';

export default function ProgressPage() {
  const { setSidebarOpen } = useOutletContext();
  const [progress, setProgress] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchProgress = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getProgress();
      setProgress(res.data);
    } catch (err) {
      if (err.response?.status === 404) {
        setProgress(null);
      } else {
        setError('We couldn\'t load your progress. Please check your connection and refresh the page.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProgress();
  }, [fetchProgress]);

  const phases = progress?.roadmap?.phases || [];
  const activePhase = phases.find((p) => p.status === 'active' || p.status === 'in_progress') || phases[0];
  const history = progress?.progressHistory || [];
  const allMilestones = phases.flatMap((p) => p.milestones || []);
  const completedMilestones = allMilestones.filter((m) => m.completed);

  return (
    <>
      <TopHeader title="Your Progress" onMenuClick={() => setSidebarOpen(true)} />
      <div className="container">
        {loading ? (
          <div className="loading-center"><div className="spinner" /></div>
        ) : error ? (
          <div className="alert alert-error">{error}</div>
        ) : !progress ? (
          <div className="card">
            <div className="empty-state">
              <TrendingUp size={48} style={{ color: 'var(--muted)' }} />
              <h2>No Progress Yet</h2>
              <p>Start completing milestones in your roadmap to track your progress here.</p>
              <Link to="/roadmap" className="btn btn-primary" style={{ marginTop: 16 }}>
                View Your Roadmap <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="page-header">
              <h1>Your Progress</h1>
              <p className="page-subtitle">Track your learning journey</p>
            </div>

            <ProgressTracker currentPhase={activePhase} phaseIndex={phases.indexOf(activePhase)} onUpdate={fetchProgress} />

            <ProgressChart history={history} />

            {completedMilestones.length > 0 && (
              <div className="card">
                <div className="card-title">Achievements</div>
                <div className="achievements-grid">
                  {completedMilestones.map((ms, i) => (
                    <AchievementBadge key={ms._id || ms.id || i} milestone={ms} />
                  ))}
                </div>
              </div>
            )}

            <ProgressHistory history={history} />
          </>
        )}
      </div>
    </>
  );
}
