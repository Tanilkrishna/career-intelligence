import { getReadinessColor } from '../../utils/helpers';

export default function ReadinessGauge({ score = 0, size = 180 }) {
  const color = getReadinessColor(score);
  const radius = (size - 20) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  const center = size / 2;

  let interpretation = 'Not Ready';
  if (score >= 70) interpretation = 'Job Ready';
  else if (score >= 40) interpretation = 'Almost There';

  return (
    <div className="readiness-gauge-wrap">
      <svg width={size} height={size} className="readiness-gauge-svg">
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="#F1F5F9"
          strokeWidth="12"
        />
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transform: 'rotate(-90deg)', transformOrigin: 'center', transition: 'stroke-dashoffset 0.8s ease' }}
        />
      </svg>
      <div className="readiness-gauge-center">
        <span className="readiness-gauge-number" style={{ color }}>{Math.round(score)}%</span>
        <span className="readiness-gauge-label">{interpretation}</span>
      </div>
    </div>
  );
}
