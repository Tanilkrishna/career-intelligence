import { getScoreColor } from '../utils/helpers';
import { LayoutList, ShieldCheck, Search, Briefcase, TrendingUp, FolderKanban, CheckCircle, AlertCircle, Lightbulb } from 'lucide-react';

const SCORE_META = [
  { key: 'sectionScore', label: 'Structure & Sections', icon: LayoutList, weight: '15%' },
  { key: 'atsScore', label: 'ATS Friendliness', icon: ShieldCheck, weight: '15%' },
  { key: 'skillMatchScore', label: 'Skill & Keyword Match', icon: Search, weight: '20%' },
  { key: 'experienceScore', label: 'Experience Quality', icon: Briefcase, weight: '15%' },
  { key: 'impactScore', label: 'Quantification & Impact', icon: TrendingUp, weight: '15%' },
  { key: 'projectScore', label: 'Project Quality', icon: FolderKanban, weight: '10%' },
  { key: 'consistencyScore', label: 'Consistency & Hygiene', icon: CheckCircle, weight: '10%' },
];

export default function ScoreBreakdown({ scores, scoreExplanations }) {
  if (!scores) return null;
  const explanationMap = {};
  if (scoreExplanations) {
    for (const exp of scoreExplanations) {
      explanationMap[exp.dimension] = exp;
    }
  }
  return (
    <div className="card">
      <div className="card-title">Score Breakdown</div>
      <div className="score-breakdown-list">
        {SCORE_META.map(({ key, label, icon: Icon, weight }) => {
          const value = scores[key] || 0;
          const color = getScoreColor(value);
          const explanation = explanationMap[label];
          return (
            <div key={key} className="score-breakdown-item">
              <div className="score-breakdown-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Icon size={16} style={{ color }} />
                  <span className="score-breakdown-label">{label}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className="score-breakdown-weight">{weight}</span>
                  <span className="score-breakdown-value" style={{ color }}>{value}</span>
                </div>
              </div>
              <div className="score-bar-track">
                <div className="score-bar-fill" style={{ width: `${value}%`, backgroundColor: color, transition: 'width 0.6s ease' }} />
              </div>
              {explanation && (
                <div style={{ marginTop: 6, padding: '8px 10px', background: '#FEF2F2', borderRadius: 'var(--radius-sm)', fontSize: '0.82rem', borderLeft: '3px solid #EF4444' }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 6, color: '#991B1B', marginBottom: 4 }}>
                    <AlertCircle size={14} style={{ marginTop: 1, flexShrink: 0 }} />
                    <span>{explanation.reason}</span>
                  </div>
                  {explanation.suggestions?.length > 0 && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 3, marginTop: 4, paddingLeft: 20 }}>
                      {explanation.suggestions.map((sug, i) => (
                        <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 4, color: '#92400E', fontSize: '0.8rem' }}>
                          <Lightbulb size={12} style={{ marginTop: 2, flexShrink: 0 }} />
                          <span>{sug}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
