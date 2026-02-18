import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import {
  Compass,
  ArrowRight,
  ShieldCheck,
  Map,
  BarChart3,
  Zap,
  Target,
  Sparkles,
} from 'lucide-react';
import ReadinessGauge from '../components/dashboard/ReadinessGauge';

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
      {/* ── NAV BAR ── */}
      <nav className="landing-nav">
        <div className="landing-nav-inner">
          <Link to="/" className="landing-nav-brand">
            <div className="sidebar-brand-icon">
              <Compass size={18} />
            </div>
            <span>CareerPath</span>
          </Link>
          <div className="landing-nav-actions">
            {user ? (
              <Link to="/dashboard" className="btn btn-primary">
                Go to Dashboard <ArrowRight size={16} />
              </Link>
            ) : (
              <>
                <Link to="/login" className="landing-nav-link">Sign in</Link>
                <Link to="/login" className="btn btn-primary">
                  Get Started <ArrowRight size={16} />
                </Link>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* ── HERO ── */}
      <section className="landing-hero">
        <div className="landing-hero-inner">
          <div className="landing-hero-badge">
            <Sparkles size={14} />
            <span>AI-Powered Career Intelligence</span>
          </div>
          <h1 className="landing-hero-title">
            See how close you are to your <span className="landing-gradient-text">dream job</span> — instantly.
          </h1>
          <p className="landing-hero-subtitle">
            Get a personalized career roadmap, skill gap analysis, and job readiness score.
            No guesswork.
          </p>
          <div className="landing-hero-actions">
            <Link to="/login" className="btn btn-primary btn-lg">
              <Zap size={18} />
              Get Started — Create Free Account
            </Link>
            <p className="landing-hero-reassure">Create a free account to get your personalized career analysis.</p>
          </div>

          {/* ── MOCK DASHBOARD PREVIEW ── */}
          <div className="landing-preview-card">
            <div className="landing-preview-header">
              <div className="landing-preview-dots">
                <span /><span /><span />
              </div>
              <span className="landing-preview-label">Career Dashboard Preview</span>
            </div>
            <div className="landing-preview-body">
              <div className="landing-preview-gauge">
                <ReadinessGauge score={68} size={140} />
              </div>
              <div className="landing-preview-stats">
                <div className="landing-preview-stat">
                  <span className="landing-preview-stat-value" style={{ color: '#4F46E5' }}>68%</span>
                  <span className="landing-preview-stat-label">Readiness Score</span>
                </div>
                <div className="landing-preview-stat">
                  <span className="landing-preview-stat-value" style={{ color: '#10B981' }}>5/13</span>
                  <span className="landing-preview-stat-label">Milestones Done</span>
                </div>
                <div className="landing-preview-stat">
                  <span className="landing-preview-stat-value" style={{ color: '#7C3AED' }}>Phase 2</span>
                  <span className="landing-preview-stat-label">Current Phase</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── FEATURES ── */}
      <section className="landing-features">
        <div className="landing-features-inner">
          <h2 className="landing-section-title">Everything you need to land your next role</h2>
          <p className="landing-section-subtitle">
            CareerPath combines AI analysis with actionable insights to accelerate your career growth.
          </p>
          <div className="landing-features-grid">
            <div className="landing-feature-card">
              <div className="landing-feature-icon" style={{ background: '#EEF2FF', color: '#4F46E5' }}>
                <BarChart3 size={24} />
              </div>
              <h3>Skill Gap Analysis</h3>
              <p>Compare your current skills against your target role requirements. See exactly what to learn next.</p>
            </div>
            <div className="landing-feature-card">
              <div className="landing-feature-icon" style={{ background: '#ECFDF5', color: '#10B981' }}>
                <Map size={24} />
              </div>
              <h3>Personalized Roadmap</h3>
              <p>Get a phased learning plan with milestones, projects, and timelines tailored to your career goal.</p>
            </div>
            <div className="landing-feature-card">
              <div className="landing-feature-icon" style={{ background: '#FEF3C7', color: '#F59E0B' }}>
                <ShieldCheck size={24} />
              </div>
              <h3>Job Readiness Score</h3>
              <p>A comprehensive score that tells you how prepared you are for your target position — and how to improve.</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ── */}
      <section className="landing-how">
        <div className="landing-how-inner">
          <h2 className="landing-section-title">How it works</h2>
          <div className="landing-steps">
            <div className="landing-step">
              <div className="landing-step-number">1</div>
              <h3>Set your target role</h3>
              <p>Choose the job you're aiming for from our curated list of tech roles.</p>
            </div>
            <div className="landing-step-arrow">
              <ArrowRight size={20} />
            </div>
            <div className="landing-step">
              <div className="landing-step-number">2</div>
              <h3>Get your analysis</h3>
              <p>We analyze your skills, experience, and resume to identify gaps and opportunities.</p>
            </div>
            <div className="landing-step-arrow">
              <ArrowRight size={20} />
            </div>
            <div className="landing-step">
              <div className="landing-step-number">3</div>
              <h3>Follow your roadmap</h3>
              <p>Track progress through milestones and watch your readiness score climb.</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── SOCIAL PROOF ── */}
      <section className="landing-proof">
        <div className="landing-proof-inner">
          <div className="landing-proof-stats">
            <div className="landing-proof-stat">
              <span className="landing-proof-stat-num">7</span>
              <span className="landing-proof-stat-label">Score Dimensions</span>
            </div>
            <div className="landing-proof-stat">
              <span className="landing-proof-stat-num">4-Phase</span>
              <span className="landing-proof-stat-label">Adaptive Roadmap</span>
            </div>
            <div className="landing-proof-stat">
              <span className="landing-proof-stat-num">100%</span>
              <span className="landing-proof-stat-label">Deterministic Scoring</span>
            </div>
          </div>
        </div>
      </section>

      {/* ── FINAL CTA ── */}
      <section className="landing-cta">
        <div className="landing-cta-inner">
          <Target size={40} style={{ color: '#818CF8' }} />
          <h2>Ready to accelerate your career?</h2>
          <p>Create a free account to get your personalized career analysis.</p>
          <Link to="/login" className="btn btn-primary btn-lg">
            Get Started — Create Free Account <ArrowRight size={18} />
          </Link>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="landing-footer">
        <div className="landing-footer-inner">
          <div className="landing-footer-brand">
            <Compass size={16} />
            <span>CareerPath</span>
          </div>
          <p>© 2026 CareerPath. Built to help you land your dream job.</p>
        </div>
      </footer>
    </div>
  );
}
