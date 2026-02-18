import { ArrowUpRight } from 'lucide-react';
import { getPriorityColor, getPriorityBg } from '../../utils/helpers';

export default function ActionItems({ gaps = [] }) {
  const sorted = [...gaps]
    .filter((g) => !g.met && g.priority !== 'met')
    .sort((a, b) => {
      const order = { critical: 0, high: 1, medium: 2 };
      return (order[a.priority] ?? 3) - (order[b.priority] ?? 3);
    })
    .slice(0, 5);

  if (!sorted.length) {
    return (
      <div className="card">
        <div className="card-title">Action Items</div>
        <div className="empty-state-small">
          <p>No action items — all gaps are covered!</p>
        </div>
      </div>
    );
  }

  return (
    <div className="card">
      <div className="card-title">Top Action Items</div>
      <div className="action-items-list">
        {sorted.map((gap, idx) => {
          const priority = gap.priority || 'medium';
          const skillName = gap.skill || gap.name;
          const current = gap.currentLevel || gap.userLevel || 'none';
          const required = gap.requiredLevel || gap.required || 'intermediate';
          return (
            <div key={idx} className="action-item">
              <span
                className="priority-badge"
                style={{
                  background: getPriorityBg(priority),
                  color: getPriorityColor(priority),
                }}
              >
                {priority}
              </span>
              <div className="action-item-content">
                <strong>{skillName}</strong>
                <span className="action-item-text">
                  Improve from <em>{current}</em> to <em>{required}</em>
                </span>
              </div>
              <ArrowUpRight size={16} style={{ color: 'var(--muted)', flexShrink: 0 }} />
            </div>
          );
        })}
      </div>
    </div>
  );
}
