import { formatTimeAgo } from '../../utils/helpers';
import { Clock } from 'lucide-react';

export default function ProgressHistory({ history = [] }) {
  if (!history.length) {
    return (
      <div className="card">
        <div className="card-title">Progress History</div>
        <div className="empty-state-small">
          <Clock size={20} />
          <p>No progress entries yet. Start completing milestones!</p>
        </div>
      </div>
    );
  }

  const sorted = [...history].sort(
    (a, b) => new Date(b.timestamp || b.date) - new Date(a.timestamp || a.date)
  );

  return (
    <div className="card">
      <div className="card-title">Progress History</div>
      <div className="progress-history-list">
        {sorted.map((entry, idx) => (
          <div key={idx} className="history-entry">
            <div className="history-entry-dot" />
            <div className="history-entry-content">
              <div className="history-entry-top">
                <span className="history-entry-desc">
                  {entry.description || entry.action || 'Milestone updated'}
                </span>
                <span className="history-entry-time">
                  {formatTimeAgo(entry.timestamp || entry.date)}
                </span>
              </div>
              {entry.skill && (
                <span className="history-entry-skill">{entry.skill}</span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
