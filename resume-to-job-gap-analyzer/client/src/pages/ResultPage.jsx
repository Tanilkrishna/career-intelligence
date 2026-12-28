import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Trophy, Target, TrendingUp, ArrowLeft, RotateCcw } from 'lucide-react';
import { getBadgeClass, getScoreColor, getReadinessColor } from '../utils/helpers';

const ResultPage = () => {
  const location = useLocation();

  const [testResult, setTestResult] = useState(null);
  const [gapAnalysis, setGapAnalysis] = useState(null);

  useEffect(() => {
    const storedTest = sessionStorage.getItem('lastTestResult');
    if (storedTest) {
      try {
        setTestResult(JSON.parse(storedTest));
      } catch {}
    }

    const storedGap = sessionStorage.getItem('gapAnalysisResults');
    if (storedGap) {
      try {
        setGapAnalysis(JSON.parse(storedGap));
      } catch {}
    }

    if (location.state?.testResult) {
      setTestResult(location.state.testResult);
    }
    if (location.state?.gapAnalysis) {
      setGapAnalysis(location.state.gapAnalysis);
    }
  }, [location.state]);

  const hasData = testResult || gapAnalysis;

  return (
    <div className="container">
      {!hasData && (
        <div className="card text-center" style={{ padding: '40px 24px' }}>
          <Target size={48} style={{ color: 'var(--muted)', marginBottom: '12px' }} />
          <h2 className="card-title" style={{ borderBottom: 'none', textAlign: 'center' }}>No Results to Display</h2>
          <p className="mt-2" style={{ color: 'var(--muted)' }}>Take a skill test or run a gap analysis to see results here.</p>
          <Link to="/" className="btn btn-primary mt-2 cta-with-arrow" style={{ marginTop: '16px' }}>
            <ArrowLeft size={16} style={{ marginRight: '6px' }} />
            Go to Dashboard
          </Link>
        </div>
      )}

      {testResult && (
        <section className="mb-2">
          <div className="section-title-row" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Trophy size={28} style={{ color: getScoreColor(testResult.overallScore) }} />
            <h1 className="section-title">Test Results</h1>
          </div>

          <div className="card">
            <h3 className="card-title">Skill Assessment Summary</h3>

            <div style={{ display: 'flex', alignItems: 'center', gap: '24px', margin: '16px 0' }}>
              <div style={{
                width: '100px',
                height: '100px',
                borderRadius: '50%',
                border: `4px solid ${getScoreColor(testResult.overallScore)}`,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}>
                <span style={{
                  fontSize: '2rem',
                  fontWeight: 800,
                  color: getScoreColor(testResult.overallScore),
                  lineHeight: 1,
                }}>
                  {Math.round(testResult.overallScore)}%
                </span>
              </div>
              <div>
                <p className="skill-test-header" style={{ marginBottom: '2px', fontSize: '1.1rem' }}>
                  Score: <span style={{ color: getScoreColor(testResult.overallScore), fontWeight: 700 }}>{Math.round(testResult.overallScore)}%</span>
                  {' '} - Level: {testResult.verifiedLevel || 'unverified'}
                </p>
                {testResult.correctCount !== undefined && testResult.totalQuestions !== undefined && (
                  <p style={{ color: 'var(--muted)', marginTop: '4px' }}>
                    You answered {testResult.correctCount} out of {testResult.totalQuestions} correctly.
                  </p>
                )}
                {testResult.verifiedLevel && (
                  <div className="mt-2">
                    <span>Verified Level: </span>
                    <span className={getBadgeClass(testResult.verifiedLevel)}>
                      {testResult.verifiedLevel}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="progress-bar-container mt-2">
              <div
                className="progress-bar-fill"
                style={{
                  width: `${testResult.overallScore}%`,
                  background: getScoreColor(testResult.overallScore),
                }}
              />
            </div>

            <p className="helper-text mt-2">Claimed level is what you selected. Verified level is based on your test answers.</p>
          </div>

          {testResult.topicScores && Object.keys(testResult.topicScores).length > 0 && (
            <div className="card mt-2">
              <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Target size={20} />
                Topic Breakdown
              </h3>
              <div className="topic-list" style={{ display: 'grid', gap: '12px', marginTop: '8px' }}>
                {Object.entries(testResult.topicScores).map(([topic, score]) => {
                  const pct = typeof score === 'object' ? score.percentage : score;
                  return (
                    <div key={topic} className="topic-row" style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '6px',
                      padding: '12px',
                      borderRadius: '6px',
                      border: '1px solid var(--line)',
                      background: 'var(--surface)',
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span className="list-dot" />
                          <strong>{topic}</strong>
                        </div>
                        <span style={{ color: getScoreColor(pct), fontWeight: 700, fontSize: '1.15rem' }}>{Math.round(pct)}%</span>
                      </div>
                      <div className="progress-bar-container" style={{ height: '6px' }}>
                        <div
                          className="progress-bar-fill"
                          style={{
                            width: `${pct}%`,
                            background: getScoreColor(pct),
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="card mt-2">
            <h3 className="card-title">Why this score?</h3>
            <p>
              Your score reflects how many submitted answers matched the correct options in this test attempt.
              Topic breakdown shows which areas were stronger or weaker within this skill.
            </p>
            <h3 className="card-title mt-2">What this means</h3>
            <p>
              Use this result as a study signal, not a final label. Low-scoring topics are good next targets for practice.
              You can retake tests any time.
            </p>
          </div>

          <div className="actions-row">
            <Link to="/" className="btn btn-secondary" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <ArrowLeft size={16} />
              Back to Dashboard
            </Link>
            {testResult.skillId && (
              <Link to={`/test/${testResult.skillId}`} className="btn btn-primary cta-with-arrow" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <RotateCcw size={16} />
                Retake Test
              </Link>
            )}
          </div>
        </section>
      )}

      {gapAnalysis && (
        <section className="mb-2">
          <div className="section-title-row" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <TrendingUp size={28} style={{ color: getReadinessColor(gapAnalysis.readinessScore) }} />
            <h1 className="section-title">Gap Analysis</h1>
            <span className="context">- {gapAnalysis.roleName || 'Selected Role'}</span>
          </div>

          <div className="card">
            <h3 className="card-title">Your Readiness Score</h3>

            <div className="readiness-wrap">
              <div className="readiness-gauge" style={{
                border: `5px solid ${getReadinessColor(gapAnalysis.readinessScore)}`,
                width: '120px',
                height: '120px',
              }}>
                <div className="readiness-gauge-score" style={{ fontSize: '2.2rem', fontWeight: 800 }}>
                  {Math.round(gapAnalysis.readinessScore)}%
                </div>
              </div>
              <div className="readiness-label" style={{ color: getReadinessColor(gapAnalysis.readinessScore), fontSize: '1.15rem', fontWeight: 700 }}>
                {gapAnalysis.readinessScore >= 70 ? 'High Readiness' : gapAnalysis.readinessScore >= 40 ? 'Moderate Readiness' : 'Low Readiness'}
              </div>
            </div>

            <div className="progress-bar-container mt-2">
              <div
                className="progress-bar-fill"
                style={{
                  width: `${gapAnalysis.readinessScore}%`,
                  background: getReadinessColor(gapAnalysis.readinessScore),
                }}
              />
            </div>

            {gapAnalysis.gaps && (
              <p className="mt-2" style={{ fontSize: '1.05rem' }}>
                <strong>{gapAnalysis.metCount}</strong> of <strong>{gapAnalysis.totalRequired}</strong> required skills met
              </p>
            )}
          </div>

          {gapAnalysis.gaps && gapAnalysis.gaps.length > 0 && (
            <div className="card mt-2">
              <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Target size={20} />
                Skill Gaps
              </h3>
              {gapAnalysis.gaps.map((item, idx) => (
                <div key={idx} className={`gap-item ${item.met ? 'met' : 'not-met'}`} style={{
                  padding: '14px',
                  borderRadius: '6px',
                  border: `1px solid ${item.met ? 'var(--success)' : 'var(--danger)'}`,
                  marginBottom: '10px',
                  background: item.met ? 'rgba(47, 148, 72, 0.04)' : 'rgba(199, 71, 71, 0.04)',
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong style={{ fontSize: '1.1rem' }}>{item.skillName}</strong>
                    <span className={item.met ? 'badge badge-advanced' : 'badge badge-not-tested'}>
                      {item.met ? 'Met' : 'Not Met'}
                    </span>
                  </div>

                  <div className="grid-2 mt-2">
                    <div>
                      <span style={{ color: 'var(--muted)', fontSize: '0.88rem' }}>Required: </span>
                      <span className={getBadgeClass(item.requiredLevel)}>{item.requiredLevel}</span>
                    </div>
                    <div>
                      <span style={{ color: 'var(--muted)', fontSize: '0.88rem' }}>Your Level: </span>
                      <span className={getBadgeClass(item.currentLevel)}>{item.currentLevel === 'none' ? 'Unverified' : item.currentLevel}</span>
                      {item.claimedLevel && <small> Self-reported · {item.claimedLevel}</small>}
                    </div>
                  </div>

                  {!item.met && item.topicScores && Object.keys(item.topicScores).length > 0 && (
                    <div className="mt-2" style={{ borderTop: '1px solid var(--line)', paddingTop: '10px', marginTop: '10px' }}>
                      <p style={{ color: 'var(--muted)', fontWeight: 600, marginBottom: '8px' }}>Weak Topics:</p>
                      {Object.entries(item.topicScores).map(([topic, score]) => {
                        const pct = typeof score === 'object' ? score.percentage : score;
                        return (
                          <div key={topic} style={{ marginBottom: '6px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.87rem' }}>
                              <span>{topic}</span>
                              <span style={{ color: getScoreColor(pct), fontWeight: 700 }}>{Math.round(pct)}%</span>
                            </div>
                            <div className="progress-bar-container" style={{ height: '8px' }}>
                              <div
                                className="progress-bar-fill"
                                style={{
                                  width: `${pct}%`,
                                  background: getScoreColor(pct),
                                }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {gapAnalysis.recommendations && gapAnalysis.recommendations.length > 0 && (
            <div className="card mt-2">
              <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <TrendingUp size={20} />
                Recommendations
              </h3>
              <ol className="recommendations mt-2" style={{ paddingLeft: '20px' }}>
                {gapAnalysis.recommendations.map((rec, idx) => (
                  <li key={idx} style={{ marginBottom: '8px', lineHeight: 1.6 }}>{rec}</li>
                ))}
              </ol>
            </div>
          )}

          <div className="card mt-2">
            <h3 className="card-title">Why this score?</h3>
            <p>
              Readiness compares your current level for each required role skill against the required level,
              with higher-impact skills weighted more heavily.
            </p>
            <h3 className="card-title mt-2">What this means</h3>
            <p>
              A skill appears as a gap when your current level is below that role's requirement or when you have not
              been assessed yet. Recommendations prioritize the most impactful gaps first.
            </p>
          </div>

          <div className="actions-row">
            <Link to="/" className="btn btn-secondary" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <ArrowLeft size={16} />
              Back to Dashboard
            </Link>
          </div>
          <p className="helper-text mt-2">This is guidance for planning, not a certification or hiring decision.</p>
        </section>
      )}
    </div>
  );
};

export default ResultPage;
