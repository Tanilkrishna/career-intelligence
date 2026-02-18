import { ShieldCheck, BookOpen, CheckCircle2, Layers } from 'lucide-react';
import { getReadinessColor } from '../../utils/helpers';

export default function QuickStats({ readinessScore = 0, skillsCount = 0, milestonesCompleted = 0, milestonesTotal = 0, currentPhase = '' }) {
  const stats = [
    {
      label: 'Readiness Score',
      value: `${Math.round(readinessScore)}%`,
      icon: ShieldCheck,
      color: getReadinessColor(readinessScore),
      bg: readinessScore >= 70 ? '#F0FDF4' : readinessScore >= 40 ? '#FFFBEB' : '#FEF2F2',
    },
    {
      label: 'Skills Assessed',
      value: skillsCount,
      icon: BookOpen,
      color: '#2563EB',
      bg: '#EFF6FF',
    },
    {
      label: 'Milestones Done',
      value: `${milestonesCompleted}/${milestonesTotal}`,
      icon: CheckCircle2,
      color: '#22C55E',
      bg: '#F0FDF4',
    },
    {
      label: 'Current Phase',
      value: currentPhase || 'N/A',
      icon: Layers,
      color: '#8B5CF6',
      bg: '#F5F3FF',
    },
  ];

  return (
    <div className="quick-stats-grid">
      {stats.map((stat, idx) => {
        const Icon = stat.icon;
        return (
          <div key={idx} className="stat-card">
            <div className="stat-card-content">
              <div className="stat-card-top">
                <Icon size={14} />
                <span>{stat.label}</span>
              </div>
              <div className="stat-value" style={{ color: stat.color }}>{stat.value}</div>
            </div>
            <div className="stat-card-icon" style={{ background: stat.bg }}>
              <Icon size={24} style={{ color: stat.color }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
