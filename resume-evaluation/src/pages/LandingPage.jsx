import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { FileText, ArrowRight, ShieldCheck, Search, LayoutList, Zap, Target, Sparkles, ChevronRight } from 'lucide-react';
import ScoreGauge from '../components/ScoreGauge';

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
            <div className="sidebar-brand-icon"><FileText size={18} /></div>
            <span>Resume Check</span>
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
          <div className="landing-hero-badge"><Sparkles size={14} /><span>Deterministic Resume Analysis</span></div>
          <h1 className="landing-hero-title">Is your resume <span className="landing-gradient-text">job-ready</span>?</h1>
          <p className="landing-hero-subtitle">Upload your resume PDF and get an instant, transparent quality score. ATS compatibility, structure, keywords, and formatting — analyzed in seconds.</p>
          <div className="landing-hero-actions">
            <Link to="/evaluate" className="btn btn-primary btn-lg"><Zap size={18} />Evaluate Your Resume</Link>
            <p className="landing-hero-reassure">Sign in or create a free account to get your personalized resume score.</p>
          </div>

          <div className="landing-preview-card">
            <div className="landing-preview-header">
              <div className="landing-preview-dots"><span /><span /><span /></div>
              <span className="landing-preview-label">Resume Score Preview</span>
            </div>
            <div className="landing-preview-body">
              <div className="landing-preview-gauge"><ScoreGauge score={68} size={140} /></div>
              <div className="landing-preview-stats">
                <div className="landing-preview-stat">
                  <span className="landing-preview-stat-value" style={{ color: '#22C55E' }}>82</span>
                  <span className="landing-preview-stat-label">Structure</span>
                </div>
                <div className="landing-preview-stat">
                  <span className="landing-preview-stat-value" style={{ color: '#F59E0B' }}>72</span>
                  <span className="landing-preview-stat-label">ATS Score</span>
                </div>
                <div className="landing-preview-stat">
                  <span className="landing-preview-stat-value" style={{ color: '#F97316' }}>65</span>
                  <span className="landing-preview-stat-label">Keywords</span>
                </div>
                <div className="landing-preview-stat">
                  <span className="landing-preview-stat-value" style={{ color: '#F59E0B' }}>70</span>
                  <span className="landing-preview-stat-label">Experience</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="landing-features">
        <div className="landing-features-inner">
          <h2 className="landing-section-title">What We Analyze</h2>
          <p className="landing-section-subtitle">Seven key dimensions that determine how well your resume performs with recruiters and applicant tracking systems.</p>
          <div className="landing-features-grid">
            <div className="landing-feature-card">
              <div className="landing-feature-icon" style={{ background: '#EEF2FF', color: '#4F46E5' }}><ShieldCheck size={24} /></div>
              <h3>ATS Compatibility</h3>
              <p>Checks for required sections, standard formatting, and machine-readable structure that ATS systems expect.</p>
            </div>
            <div className="landing-feature-card">
              <div className="landing-feature-icon" style={{ background: '#ECFDF5', color: '#10B981' }}><LayoutList size={24} /></div>
              <h3>Structure Quality</h3>
              <p>Evaluates section ordering, content hierarchy, and overall document organization for readability.</p>
            </div>
            <div className="landing-feature-card">
              <div className="landing-feature-icon" style={{ background: '#FFFBEB', color: '#F59E0B' }}><Search size={24} /></div>
              <h3>Keyword Optimization</h3>
              <p>Scans for industry-relevant keywords, technical skills, and action verbs that match job descriptions.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="landing-how">
        <div className="landing-how-inner">
          <h2 className="landing-section-title">How It Works</h2>
          <p className="landing-section-subtitle">Three simple steps to get your resume evaluated and improve your chances.</p>
          <div className="landing-steps">
            <div className="landing-step">
              <div className="landing-step-number">1</div>
              <h3>Upload Your Resume</h3>
              <p>Drop your resume PDF into our analyzer. Quick, simple, and secure.</p>
            </div>
            <div className="landing-step-arrow"><ChevronRight size={24} /></div>
            <div className="landing-step">
              <div className="landing-step-number">2</div>
              <h3>Get Instant Score</h3>
              <p>Our engine analyzes ATS compatibility, structure, keywords, and formatting in seconds.</p>
            </div>
            <div className="landing-step-arrow"><ChevronRight size={24} /></div>
            <div className="landing-step">
              <div className="landing-step-number">3</div>
              <h3>Fix & Improve</h3>
              <p>Follow actionable suggestions to improve your score and land more interviews.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="landing-proof">
        <div className="landing-proof-inner">
          <div className="landing-proof-stats">
            <div className="landing-proof-stat">
              <span className="landing-proof-stat-num">7</span>
              <span className="landing-proof-stat-label">Score Dimensions</span>
            </div>
            <div className="landing-proof-stat">
              <span className="landing-proof-stat-num">{"< 5s"}</span>
              <span className="landing-proof-stat-label">Analysis Time</span>
            </div>
            <div className="landing-proof-stat">
              <span className="landing-proof-stat-num">100%</span>
              <span className="landing-proof-stat-label">Transparent</span>
            </div>
          </div>
        </div>
      </section>

      <section className="landing-cta">
        <div className="landing-cta-inner">
          <h2>Ready to improve your resume?</h2>
          <p>Sign in to upload your resume and get a detailed, accurate quality score.</p>
          <Link to="/login" className="btn btn-primary btn-lg"><Target size={18} />Get Started — Sign In</Link>
        </div>
      </section>

      <footer className="landing-footer">
        <div className="landing-footer-inner">
          <div className="landing-footer-brand"><FileText size={16} /><span>Resume Check</span></div>
          <p>Part of the Career Intelligence Platform</p>
        </div>
      </footer>
    </div>
  );
}
