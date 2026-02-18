import { getPriorityColor, getPriorityBg } from '../../utils/helpers';
import { AlertTriangle } from 'lucide-react';

export default function SkillGapSummary({ gaps = [] }) {
  if (!gaps.length) {
    return (
      <div className="card">
        <div className="card-title">Skill Gaps</div>
        <div className="empty-state-small">
          <AlertTriangle size={20} />
          <p>No skill gap data available yet.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="card">
      <div className="card-title">Skill Gaps</div>
      <div className="skill-gap-list">
        {gaps.map((gap, idx) => {
          const priority = gap.priority || (gap.met ? 'met' : gap.gapSize > 2 ? 'critical' : gap.gapSize > 1 ? 'high' : 'medium');
          return (
            <div key={idx} className="skill-gap-item">
              <div className="skill-gap-info">
                <span className="skill-gap-name">{gap.skill || gap.name}</span>
                <span className="skill-gap-levels">
                  <span className="skill-gap-current">{gap.currentLevel || gap.userLevel || 'None'}</span>
                  <span className="skill-gap-arrow">→</span>
                  <span className="skill-gap-required">{gap.requiredLevel || gap.required || 'N/A'}</span>
                </span>
              </div>
              <span
                className="priority-badge"
                style={{
                  background: getPriorityBg(priority),
                  color: getPriorityColor(priority),
                }}
              >
                {priority}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
