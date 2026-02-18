import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Target, ArrowRight, Zap, Search, ShieldCheck, BarChart3, Sparkles, ChevronRight } from 'lucide-react';

export default function LandingPage() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}>
        <div className="spinner" />
      </div>
    );
  }

  return (
    <div className="landing-page">
      <nav className="landing-nav">
        <div className="landing-nav-inner">
          <Link to="/" className="landing-nav-brand">
            <div className="sidebar-brand-icon"><Target size={18} /></div>
            <span>Skill Analysis</span>
          </Link>
          <div className="landing-nav-actions">
            {user ? (
              <Link to="/dashboard" className="btn btn-primary">Go to Dashboard <ArrowRight size={16} /></Link>
            ) : (
              <>
                <Link to="/login" className="landing-nav-link">Sign in</Link>
                <Link to="/login" className="btn btn-primary">Get Started <ArrowRight size={16} /></Link>
              </>
            )}
          </div>
        </div>
      </nav>

      <section className="landing-hero">
        <div className="landing-hero-inner">
          <div className="landing-hero-badge"><Sparkles size={14} /><span>Structured Skill Assessment</span></div>
          <h1 className="landing-hero-title">Know your skills. <span className="landing-gradient-text">Close the gap.</span></h1>
          <p className="landing-hero-subtitle">Declare your skills, take structured assessments, and see exactly where you stand against your target role.</p>
          <div className="landing-hero-actions">
            <Link to="/login" className="btn btn-primary btn-lg"><Zap size={18} />Start Skill Analysis</Link>
            <p className="landing-hero-reassure">Sign in or create a free account to start your skill assessment.</p>
          </div>
        </div>
      </section>

      <section className="landing-features">
        <div className="landing-features-inner">
          <h2 className="landing-section-title">What You Can Do</h2>
          <p className="landing-section-subtitle">Declare, test, and analyze your skills against real job requirements.</p>
          <div className="landing-features-grid">
            <div className="landing-feature-card">
              <div className="landing-feature-icon" style={{ background: '#EEF2FF', color: '#4F46E5' }}><Zap size={24} /></div>
              <h3>Skill Declaration</h3>
              <p>Declare your skills with self-assessed levels. Build a comprehensive skill profile across languages, frameworks, and tools.</p>
            </div>
            <div className="landing-feature-card">
              <div className="landing-feature-icon" style={{ background: '#ECFDF5', color: '#10B981' }}><ShieldCheck size={24} /></div>
              <h3>Structured Testing</h3>
              <p>Take topic-based skill assessments to verify your level. Get a verified score that carries more weight than self-assessment.</p>
            </div>
            <div className="landing-feature-card">
              <div className="landing-feature-icon" style={{ background: '#FEF3C7', color: '#F59E0B' }}><BarChart3 size={24} /></div>
              <h3>Gap Analysis</h3>
              <p>Compare your skill profile against target role requirements. See which skills to learn and which to improve.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="landing-how">
        <div className="landing-how-inner">
          <h2 className="landing-section-title">How It Works</h2>
          <p className="landing-section-subtitle">Three simple steps to assess your skills and identify gaps.</p>
          <div className="landing-steps">
            <div className="landing-step">
              <div className="landing-step-number">1</div>
              <h3>Declare Your Skills</h3>
              <p>Select skills and set your self-assessed level from beginner to advanced.</p>
            </div>
            <div className="landing-step-arrow"><ChevronRight size={24} /></div>
            <div className="landing-step">
              <div className="landing-step-number">2</div>
              <h3>Take Assessments</h3>
              <p>Verify your skills through structured tests with topic-level scoring.</p>
            </div>
            <div className="landing-step-arrow"><ChevronRight size={24} /></div>
            <div className="landing-step">
              <div className="landing-step-number">3</div>
              <h3>Analyze Gaps</h3>
              <p>See how your skills stack up against real job role requirements.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="landing-proof">
        <div className="landing-proof-inner">
          <div className="landing-proof-stats">
            <div className="landing-proof-stat">
              <span className="landing-proof-stat-num">3</span>
              <span className="landing-proof-stat-label">Skill Levels</span>
            </div>
            <div className="landing-proof-stat">
              <span className="landing-proof-stat-num">Per-Topic</span>
              <span className="landing-proof-stat-label">Score Breakdown</span>
            </div>
            <div className="landing-proof-stat">
              <span className="landing-proof-stat-num">100%</span>
              <span className="landing-proof-stat-label">Deterministic</span>
            </div>
          </div>
        </div>
      </section>

      <section className="landing-cta">
        <div className="landing-cta-inner">
          <Target size={18} />
          <h2>Ready to analyze your skills?</h2>
          <p>Sign in to declare skills, take assessments, and identify your gaps.</p>
          <Link to="/login" className="btn btn-primary btn-lg">Get Started — Sign In</Link>
        </div>
      </section>

      <footer className="landing-footer">
        <div className="landing-footer-inner">
          <div className="landing-footer-brand"><Target size={16} /><span>Skill Analysis</span></div>
          <p>Part of the Career Intelligence Platform</p>
        </div>
      </footer>
    </div>
  );
}
