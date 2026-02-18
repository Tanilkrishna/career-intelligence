import PhaseCard from './PhaseCard';

export default function RoadmapTimeline({ phases = [], onMilestoneToggle }) {
  if (!phases.length) {
    return (
      <div className="card">
        <div className="empty-state-small">
          <p>No roadmap phases available yet. Set your career goal to generate a roadmap.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="roadmap-timeline">
      {phases.map((phase, idx) => {
        const isCompleted = phase.status === 'completed';
        const isActive = phase.status === 'active' || phase.status === 'in_progress';
        const isLocked = phase.status === 'locked' || (!isCompleted && !isActive);

        return (
          <div key={phase._id || phase.id || idx} className="roadmap-timeline-item">
            <div className="timeline-connector">
              <div className={`timeline-dot${isCompleted ? ' completed' : isActive ? ' active' : ''}`}>
                {isCompleted ? '✓' : idx + 1}
              </div>
              {idx < phases.length - 1 && (
                <div className={`timeline-line${isCompleted ? ' completed' : ''}`} />
              )}
            </div>
            <div className="timeline-content">
              <PhaseCard
                phase={phase}
                phaseIndex={idx}
                isActive={isActive}
                isCompleted={isCompleted}
                isLocked={isLocked}
                onMilestoneToggle={onMilestoneToggle}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
