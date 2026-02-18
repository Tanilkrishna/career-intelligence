import { getSeverityColor, getSeverityBg } from '../utils/helpers';
import { AlertTriangle, AlertCircle, Info } from 'lucide-react';

const SEVERITY_ICON = { critical: AlertTriangle, warning: AlertCircle, info: Info };

export default function IssuesList({ issues }) {
  if (!issues || issues.length === 0) {
    return (
      <div className="card">
        <div className="card-title">Issues & Suggestions</div>
        <p style={{ color: 'var(--muted)', padding: '20px 0', textAlign: 'center' }}>No issues found — great job!</p>
      </div>
    );
  }
  return (
    <div className="card">
      <div className="card-title">Issues & Suggestions ({issues.length})</div>
      <div className="issues-list">
        {issues.map((issue, idx) => {
          const Icon = SEVERITY_ICON[issue.severity] || Info;
          const color = getSeverityColor(issue.severity);
          const bg = getSeverityBg(issue.severity);
          return (
            <div key={idx} className="issue-item" style={{ borderLeft: `3px solid ${color}` }}>
              <div className="issue-header">
                <div className="issue-badge" style={{ backgroundColor: bg, color }}>
                  <Icon size={14} /><span>{issue.severity}</span>
                </div>
                <span className="issue-category">{issue.category}</span>
              </div>
              <p className="issue-message">{issue.message}</p>
              {issue.suggestion && <p className="issue-suggestion">💡 {issue.suggestion}</p>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
