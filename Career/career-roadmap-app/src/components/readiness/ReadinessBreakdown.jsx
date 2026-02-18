export default function ReadinessBreakdown({ breakdown }) {
  const factors = breakdown || [
    { name: 'Skill Coverage', weight: 60, score: 0 },
    { name: 'Project Relevance', weight: 20, score: 0 },
    { name: 'Experience', weight: 10, score: 0 },
    { name: 'Resume Quality', weight: 10, score: 0 },
  ];

  return (
    <div className="card">
      <div className="card-title">Readiness Breakdown</div>
      <div className="breakdown-list">
        {factors.map((factor, idx) => {
          const pct = factor.score ?? factor.percentage ?? 0;
          const barColor = pct >= 70 ? '#22C55E' : pct >= 40 ? '#F59E0B' : '#EF4444';
          return (
            <div key={idx} className="breakdown-item">
              <div className="breakdown-header">
                <span className="breakdown-name">{factor.name}</span>
                <span className="breakdown-values">
                  <span className="breakdown-score">{Math.round(pct)}%</span>
                  <span className="breakdown-weight">({factor.weight}% weight)</span>
                </span>
              </div>
              <div className="breakdown-bar-track">
                <div
                  className="breakdown-bar-fill"
                  style={{ width: `${pct}%`, background: barColor }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
