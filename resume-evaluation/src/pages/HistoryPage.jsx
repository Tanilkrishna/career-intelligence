import { useState, useEffect } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import TopHeader from '../components/TopHeader';
import { getEvaluationHistory } from '../services/resumeApi';
import { getScoreColor, formatDate } from '../utils/helpers';
import { TrendingUp, TrendingDown, FileText, ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';

function DeltaBadge({ value }) {
  if (value == null || value === 0) return null;
  const color = value > 0 ? '#10B981' : '#EF4444';
  const Icon = value > 0 ? TrendingUp : TrendingDown;
  return <span className="history-item-trend" style={{ color }}><Icon size={14} />{value > 0 ? `+${value}` : value}</span>;
}

export default function HistoryPage() {
  const { setSidebarOpen } = useOutletContext();
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const { data } = await getEvaluationHistory(page);
        setHistory(data.evaluations || []);
        setTotalPages(data.totalPages || 1);
      } catch {
        setHistory([]);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [page]);

  return (
    <>
      <TopHeader title="Evaluation History" onMenuClick={() => setSidebarOpen(true)} />
      <div className="container">
        {loading ? (
          <div className="loading-center"><div className="spinner" /></div>
        ) : history.length === 0 ? (
          <div className="card">
            <div className="empty-state">
              <FileText size={40} style={{ color: 'var(--muted)' }} />
              <h2>No Evaluations Yet</h2>
              <p>Once you evaluate your resume, your history will appear here so you can track improvements over time.</p>
              <Link to="/evaluate" className="btn btn-primary" style={{ marginTop: 8 }}>Evaluate My Resume <ArrowRight size={16} /></Link>
            </div>
          </div>
        ) : (
          <>
            <div className="history-list">
              {history.map((item, idx) => {
                const d = item.delta;
                return (
                  <div key={item.evaluationId || idx} className="card history-item">
                    <div className="history-item-left">
                      <span className="history-item-date">{formatDate(item.createdAt)}</span>
                      {item.fileName && (
                        <span className="history-item-preview">{item.fileName}</span>
                      )}
                      <div className="history-item-subscores">
                        <div className="history-subscore">
                          <span className="history-subscore-value" style={{ color: getScoreColor(item.atsScore) }}>{item.atsScore}</span>
                          <span className="history-subscore-label">ATS</span>
                          {d && <DeltaBadge value={d.atsScore} />}
                        </div>
                        <div className="history-subscore">
                          <span className="history-subscore-value" style={{ color: getScoreColor(item.sectionScore || item.structureScore) }}>{item.sectionScore || item.structureScore}</span>
                          <span className="history-subscore-label">Structure</span>
                          {d && <DeltaBadge value={d.sectionScore} />}
                        </div>
                        <div className="history-subscore">
                          <span className="history-subscore-value" style={{ color: getScoreColor(item.skillMatchScore || item.keywordScore) }}>{item.skillMatchScore || item.keywordScore}</span>
                          <span className="history-subscore-label">Keywords</span>
                          {d && <DeltaBadge value={d.skillMatchScore} />}
                        </div>
                        <div className="history-subscore">
                          <span className="history-subscore-value" style={{ color: getScoreColor(item.experienceScore) }}>{item.experienceScore}</span>
                          <span className="history-subscore-label">Experience</span>
                          {d && <DeltaBadge value={d.experienceScore} />}
                        </div>
                      </div>
                    </div>
                    <div className="history-item-right">
                      {d && <DeltaBadge value={d.finalScore} />}
                      <span className="history-item-score" style={{ color: getScoreColor(item.finalScore || item.overallScore) }}>
                        {item.finalScore || item.overallScore}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {totalPages > 1 && (
              <div className="pagination">
                <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}>
                  <ChevronLeft size={16} />
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                  <button key={p} className={p === page ? 'active' : ''} onClick={() => setPage(p)}>{p}</button>
                ))}
                <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages}>
                  <ChevronRight size={16} />
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}
