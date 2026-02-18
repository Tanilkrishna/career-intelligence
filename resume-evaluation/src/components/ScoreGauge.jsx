import { getScoreColor, getScoreLabel } from '../utils/helpers';

export default function ScoreGauge({ score = 0, size = 180, label }) {
  const color = getScoreColor(score);
  const radius = (size - 20) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  const center = size / 2;

  return (
    <div className="score-gauge-wrap">
      <svg width={size} height={size} className="score-gauge-svg">
        <circle cx={center} cy={center} r={radius} fill="none" stroke="#F1F5F9" strokeWidth="12" />
        <circle cx={center} cy={center} r={radius} fill="none" stroke={color} strokeWidth="12" strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={offset} style={{ transform: 'rotate(-90deg)', transformOrigin: 'center', transition: 'stroke-dashoffset 0.8s ease' }} />
      </svg>
      <div className="score-gauge-center">
        <span className="score-gauge-number" style={{ color }}>{Math.round(score)}</span>
        <span className="score-gauge-label">{label || getScoreLabel(score)}</span>
      </div>
    </div>
  );
}
