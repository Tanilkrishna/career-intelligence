import { useState } from 'react';
import MilestoneItem from '../roadmap/MilestoneItem';
import { updateProgress } from '../../api/careerApi';

export default function ProgressTracker({ currentPhase, phaseIndex = 0, onUpdate }) {
  const [updating, setUpdating] = useState(false);

  if (!currentPhase) {
    return (
      <div className="card">
        <div className="card-title">Current Phase</div>
        <div className="empty-state-small">
          <p>No active phase. Set up your career profile to get started.</p>
        </div>
      </div>
    );
  }

  const milestones = currentPhase.milestones || [];
  const completed = milestones.filter((m) => m.completed).length;
  const total = milestones.length;
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;

  const handleMilestoneToggle = async (pIdx, mIdx, isCompleted) => {
    setUpdating(true);
    try {
      await updateProgress({
        phaseIndex: pIdx,
        milestoneIndex: mIdx,
        completed: isCompleted,
      });
      if (onUpdate) onUpdate();
    } catch (err) {
      console.error('Failed to update milestone:', err);
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="card">
      <div className="card-title">{currentPhase.name || currentPhase.title || 'Current Phase'}</div>
      <div className="progress-tracker-header">
        <div className="progress-tracker-pct">
          <span className="progress-pct-num">{pct}%</span>
          <span className="progress-pct-label">Complete</span>
        </div>
        <div className="progress-tracker-bar">
          <div className="progress-bar-container">
            <div className="progress-bar-fill" style={{ width: `${pct}%` }} />
          </div>
          <span className="progress-bar-count">{completed} of {total} milestones</span>
        </div>
      </div>

      <div className="progress-milestones" style={{ opacity: updating ? 0.6 : 1 }}>
        {milestones.map((ms, i) => (
          <MilestoneItem
            key={ms._id || ms.id || i}
            milestone={ms}
            phaseIndex={phaseIndex}
            milestoneIndex={i}
            onToggle={handleMilestoneToggle}
          />
        ))}
      </div>
    </div>
  );
}
