import { useState } from 'react';
import { Check } from 'lucide-react';
import { formatDate } from '../../utils/helpers';

export default function MilestoneItem({ milestone, phaseIndex, milestoneIndex, onToggle }) {
  const [animating, setAnimating] = useState(false);
  const completed = milestone.completed || false;

  const handleToggle = async () => {
    setAnimating(true);
    if (onToggle) {
      await onToggle(phaseIndex, milestoneIndex, !completed);
    }
    setTimeout(() => setAnimating(false), 400);
  };

  return (
    <div className={`milestone-item${completed ? ' completed' : ''}`}>
      <button
        className={`milestone-checkbox${completed ? ' checked' : ''}${animating ? ' animating' : ''}`}
        onClick={handleToggle}
        aria-label={completed ? 'Mark incomplete' : 'Mark complete'}
      >
        {completed && <Check size={14} />}
      </button>
      <div className="milestone-content">
        <span className={`milestone-title${completed ? ' done' : ''}`}>
          {milestone.title || milestone.name}
        </span>
        {completed && milestone.completedAt && (
          <span className="milestone-date">Completed {formatDate(milestone.completedAt)}</span>
        )}
      </div>
    </div>
  );
}
