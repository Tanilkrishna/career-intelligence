import { Lightbulb } from 'lucide-react';

export default function ScoreExplanation({ feedback }) {
  if (!feedback) {
    return null;
  }

  return (
    <div className="card score-explanation">
      <div className="score-explanation-header">
        <div className="score-explanation-icon">
          <Lightbulb size={20} />
        </div>
        <h3 className="card-title" style={{ borderBottom: 'none', marginBottom: 0, paddingBottom: 0 }}>
          AI Insights
        </h3>
      </div>
      <div className="score-explanation-body">
        {typeof feedback === 'string' ? (
          <p>{feedback}</p>
        ) : (
          <>
            {feedback.summary && <p className="explanation-summary">{feedback.summary}</p>}
            {feedback.strengths && feedback.strengths.length > 0 && (
              <div className="explanation-section">
                <h4>Strengths</h4>
                <ul>
                  {feedback.strengths.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>
            )}
            {feedback.improvements && feedback.improvements.length > 0 && (
              <div className="explanation-section">
                <h4>Areas to Improve</h4>
                <ul>
                  {feedback.improvements.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
