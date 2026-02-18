import { Link } from 'react-router-dom';
import { Target, Clock, BarChart3, ArrowRight } from 'lucide-react';

export default function CareerGoalCard({ profile }) {
  if (!profile || !profile.targetRole) {
    return (
      <div className="card career-goal-card">
        <div className="card-title">Career Goal</div>
        <div className="empty-state-small">
          <Target size={24} />
          <p>No career goal set yet.</p>
          <Link to="/profile" className="btn btn-primary" style={{ marginTop: 12 }}>
            Set Your Goal <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    );
  }

  const roleName = profile.targetRole?.title || profile.targetRole?.name || profile.targetRole || 'Target Role';
  const demand = profile.targetRole?.demandLevel || profile.demandLevel || 'High';
  const timeline = profile.estimatedTimeline || profile.targetRole?.estimatedTimeline || '3-6 months';

  return (
    <div className="card career-goal-card">
      <div className="card-title">Career Goal</div>
      <div className="career-goal-content">
        <div className="career-goal-role">
          <Target size={20} style={{ color: 'var(--primary)' }} />
          <span className="career-goal-role-name">{roleName}</span>
        </div>
        <div className="career-goal-meta">
          <div className="career-goal-meta-item">
            <BarChart3 size={16} />
            <span>Demand: <strong>{demand}</strong></span>
          </div>
          <div className="career-goal-meta-item">
            <Clock size={16} />
            <span>Timeline: <strong>{timeline}</strong></span>
          </div>
        </div>
        <Link to="/profile" className="btn btn-secondary" style={{ marginTop: 16 }}>
          Change Goal <ArrowRight size={14} />
        </Link>
      </div>
    </div>
  );
}
