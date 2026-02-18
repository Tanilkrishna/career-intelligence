import { Link } from 'react-router-dom';
import { computeNextAction, getBlockerExplanation } from '../utils/clarity';
import { ArrowRight } from 'lucide-react';

const APP_URLS = {
  skill: import.meta.env.VITE_SKILL_APP_URL || 'http://localhost:3000',
  career: import.meta.env.VITE_CAREER_APP_URL || 'http://localhost:3001',
  resume: import.meta.env.VITE_RESUME_APP_URL || 'http://localhost:3002',
};

export default function NextActionCard({ data, currentApp }) {
  const action = computeNextAction(data);
  const explanation = getBlockerExplanation(action);

  const isInternal = action.appHint === currentApp;
  const targetUrl = isInternal ? action.route : `${APP_URLS[action.appHint]}${action.route}`;

  return (
    <div style={{
      padding: '20px 24px',
      borderRadius: 'var(--radius, 12px)',
      background: 'linear-gradient(135deg, #EEF2FF, #F8FAFC)',
      border: '1px solid var(--border, #E2E8F0)',
      marginBottom: 16,
    }}>
      <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--primary, #4F46E5)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>
        What to do next
      </div>
      <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: 4, color: 'var(--text, #1E293B)' }}>
        {action.title}
      </h3>
      <p style={{ fontSize: '0.88rem', color: 'var(--muted, #64748B)', marginBottom: 14 }}>
        {action.description}
      </p>
      {isInternal ? (
        <Link to={action.route} className="btn btn-primary btn-sm" style={{ fontSize: '0.85rem' }}>
          {action.cta} <ArrowRight size={14} />
        </Link>
      ) : (
        <a href={targetUrl} className="btn btn-primary btn-sm" style={{ fontSize: '0.85rem' }}>
          {action.cta} <ArrowRight size={14} />
        </a>
      )}
      {explanation ? (
        <div style={{
          marginTop: 14,
          paddingTop: 12,
          borderTop: '1px solid var(--border, #E2E8F0)',
          fontSize: '0.82rem',
          color: 'var(--muted, #64748B)',
          lineHeight: 1.5,
        }}>
          <div style={{ fontWeight: 600, fontSize: '0.75rem', color: 'var(--primary, #4F46E5)', marginBottom: 4 }}>
            Why this step?
          </div>
          <p style={{ margin: '0 0 4px' }}>{explanation.whyItMatters}</p>
          <p style={{ margin: '0 0 4px' }}>{explanation.afterUnlock}</p>
          {explanation.completionCriteria && (
            <p style={{ margin: 0, fontStyle: 'italic' }}>{explanation.completionCriteria}</p>
          )}
        </div>
      ) : (
        <p style={{
          marginTop: 14,
          paddingTop: 12,
          borderTop: '1px solid var(--border, #E2E8F0)',
          fontSize: '0.82rem',
          color: 'var(--muted, #64748B)',
          lineHeight: 1.5,
        }}>
          No blockers detected — you're ready to proceed.
        </p>
      )}
    </div>
  );
}
