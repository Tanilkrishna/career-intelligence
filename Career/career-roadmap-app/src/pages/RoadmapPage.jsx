import { useState, useEffect, useCallback } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import TopHeader from '../components/layout/TopHeader';
import RoadmapTimeline from '../components/roadmap/RoadmapTimeline';
import { getRoadmap, updateProgress } from '../api/careerApi';
import { Map, Lightbulb, ArrowRight } from 'lucide-react';

export default function RoadmapPage() {
  const { setSidebarOpen } = useOutletContext();
  const [roadmap, setRoadmap] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchRoadmap = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getRoadmap();
      setRoadmap(res.data);
    } catch (err) {
      if (err.response?.status === 400 || err.response?.status === 404) {
        setRoadmap(null);
      } else {
        setError('We couldn\'t load your roadmap. Please check your connection and refresh the page.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRoadmap();
  }, [fetchRoadmap]);

  const phases = roadmap?.roadmap?.phases || [];
  const targetRole = roadmap?.targetRole || roadmap?.roleName || '';
  const aiInsight = roadmap?.aiInsights?.roadmapExplanation || roadmap?.explanation || '';

  const handleMilestoneToggle = async (phaseIndex, milestoneIndex, completed) => {
    try {
      await updateProgress({ phaseIndex, milestoneIndex, completed });
      fetchRoadmap();
    } catch {
      // Milestone update failed — UI will be refreshed on next fetch
    }
  };

  return (
    <>
      <TopHeader title="Learning Roadmap" onMenuClick={() => setSidebarOpen(true)} />
      <div className="container">
        {loading ? (
          <div className="loading-center"><div className="spinner" /></div>
        ) : error ? (
          <div className="alert alert-error">{error}</div>
        ) : !roadmap || !phases.length ? (
          <div className="card">
            <div className="empty-state">
              <Map size={48} style={{ color: 'var(--muted)' }} />
              <h2>No Roadmap Yet</h2>
              <p>Set your target role in your career profile to generate a personalized learning roadmap.</p>
              <Link to="/profile" className="btn btn-primary" style={{ marginTop: 16 }}>
                Set Target Role <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="page-header">
              <h1>Your Learning Roadmap</h1>
              {targetRole && <p className="page-subtitle">Path to <strong>{targetRole}</strong></p>}
            </div>

            {aiInsight && (
              <div className="card ai-insight-card">
                <div className="ai-insight-header">
                  <Lightbulb size={18} style={{ color: '#F59E0B' }} />
                  <strong>AI Insight</strong>
                </div>
                <p className="ai-insight-text">{aiInsight}</p>
              </div>
            )}

            <RoadmapTimeline phases={phases} onMilestoneToggle={handleMilestoneToggle} />
          </>
        )}
      </div>
    </>
  );
}
