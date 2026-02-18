import { computeStatus } from '../utils/clarity';

const LEVEL_COLORS = {
  'Beginner': '#F97316',
  'Intermediate': '#F59E0B',
  'Advanced': '#3B82F6',
  'Job Ready': '#22C55E',
};

const CONFIDENCE_LABELS = {
  'Low': 'Limited data',
  'Medium': 'Partial data',
  'High': 'Verified data',
};

export default function StatusBanner({ data }) {
  const status = computeStatus(data);

  const levelColor = LEVEL_COLORS[status.level] || '#6B7280';

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      gap: 12,
      padding: '10px 16px',
      borderRadius: 'var(--radius-sm, 8px)',
      background: 'var(--surface, #F8FAFC)',
      border: '1px solid var(--border, #E2E8F0)',
      marginBottom: 16,
      fontSize: '0.85rem',
      flexWrap: 'wrap',
    }}>
      <span style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        fontWeight: 700,
        color: levelColor,
      }}>
        <span style={{
          width: 8,
          height: 8,
          borderRadius: '50%',
          background: levelColor,
          flexShrink: 0,
        }} />
        {status.level}
      </span>
      <span style={{ color: 'var(--muted, #64748B)' }}>
        {status.readinessLabel}
      </span>
      {status.primaryGap && (
        <span style={{
          marginLeft: 'auto',
          color: 'var(--muted, #64748B)',
          fontSize: '0.82rem',
        }}>
          Focus: <strong style={{ color: 'var(--text, #1E293B)' }}>{status.primaryGap}</strong>
        </span>
      )}
      {status.estimatedWeeks != null && (
        <span style={{
          fontSize: '0.78rem',
          color: 'var(--muted, #64748B)',
          padding: '2px 8px',
          background: `${levelColor}12`,
          borderRadius: 99,
        }}>
          ~{status.estimatedWeeks}w left
        </span>
      )}
    </div>
  );
}
