import { Award } from 'lucide-react';

export default function AchievementBadge({ milestone }) {
  const completed = milestone.completed || false;

  return (
    <div className={`achievement-badge${completed ? ' earned' : ''}`}>
      <div className={`achievement-icon${completed ? ' earned' : ''}`}>
        <Award size={18} />
      </div>
      <span className="achievement-label">
        {milestone.title || milestone.name}
      </span>
    </div>
  );
}
