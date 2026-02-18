import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import {
  Target,
  ArrowRight,
  ArrowDown,
  Search,
  Map,
  FileText,
  ChevronRight,
  CheckCircle,
  AlertTriangle,
  HelpCircle,
  XCircle,
} from 'lucide-react';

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
      {/* ── NAV ── */}
      <nav className="landing-nav">
        <div className="landing-nav-inner">
          <Link to="/" className="landing-nav-brand">
            <div className="sidebar-brand-icon"><Target size={18} /></div>
            <span>Career Intelligence</span>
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

      {/* ── 1. HERO — Outcome-driven ── */}
      <section className="landing-hero">
        <div className="landing-hero-inner">
          <h1 className="landing-hero-title">
            Find out exactly where you stand — and <span className="landing-gradient-text">what to do next.</span>
          </h1>
          <p className="landing-hero-subtitle">
            A structured system that measures your career readiness against real job roles, identifies your gaps, and gives you a clear next step. Not a course. Not a resume checker. A career status check.
          </p>
          <div className="landing-hero-actions">
            <Link to="/login" className="btn btn-primary btn-lg">
              Check Your Career Status <ArrowRight size={18} />
            </Link>
            <a href="#how-it-works" className="landing-nav-link" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              See how it works <ArrowDown size={14} />
            </a>
          </div>
        </div>
      </section>

      {/* ── 2. PROBLEM STATEMENT — Empathy ── */}
      <section className="landing-features" style={{ paddingBottom: 40 }}>
        <div className="landing-features-inner">
          <h2 className="landing-section-title">Career confusion is expensive</h2>
          <p className="landing-section-subtitle" style={{ maxWidth: 600 }}>
            Most people know they want to grow — but not where they actually stand, what's holding them back, or what to prioritize next.
          </p>
          <div className="landing-features-grid" style={{ maxWidth: 800, margin: '0 auto' }}>
            <div className="landing-feature-card" style={{ textAlign: 'center', padding: '24px 20px' }}>
              <HelpCircle size={28} style={{ color: '#6B7280', marginBottom: 12 }} />
              <p style={{ fontSize: '0.92rem', color: 'var(--text)', fontWeight: 500, lineHeight: 1.6, margin: 0 }}>
                "I've been learning for months but I don't know if I'm actually ready."
              </p>
            </div>
            <div className="landing-feature-card" style={{ textAlign: 'center', padding: '24px 20px' }}>
              <HelpCircle size={28} style={{ color: '#6B7280', marginBottom: 12 }} />
              <p style={{ fontSize: '0.92rem', color: 'var(--text)', fontWeight: 500, lineHeight: 1.6, margin: 0 }}>
                "I don't know which skills to focus on — there are too many options."
              </p>
            </div>
            <div className="landing-feature-card" style={{ textAlign: 'center', padding: '24px 20px' }}>
              <HelpCircle size={28} style={{ color: '#6B7280', marginBottom: 12 }} />
              <p style={{ fontSize: '0.92rem', color: 'var(--text)', fontWeight: 500, lineHeight: 1.6, margin: 0 }}>
                "My resume feels fine but I keep getting rejected and I don't know why."
              </p>
            </div>
          </div>
          <p style={{ fontSize: '0.95rem', color: 'var(--muted)', marginTop: 32, maxWidth: 520, marginLeft: 'auto', marginRight: 'auto', lineHeight: 1.7 }}>
            This platform replaces guesswork with structure. You'll know your status, your gaps, and your next move — based on data, not opinions.
          </p>
        </div>
      </section>

      {/* ── 3. THE SYSTEM — Mental Model ── */}
      <section className="landing-how" style={{ paddingTop: 60, paddingBottom: 60 }}>
        <div className="landing-how-inner">
          <h2 className="landing-section-title">One system. Three stages.</h2>
          <p className="landing-section-subtitle">Every user follows the same path — from clarity to action to readiness.</p>
          <div className="landing-steps" style={{ marginTop: 40 }}>
            <div className="landing-step">
              <div style={{ width: 52, height: 52, borderRadius: 14, background: '#EEF2FF', color: '#4F46E5', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
                <Search size={24} />
              </div>
              <h3>Discover</h3>
              <p>Measure your skills against real job role requirements and find out where you actually stand.</p>
            </div>
            <div className="landing-step-arrow"><ChevronRight size={24} /></div>
            <div className="landing-step">
              <div style={{ width: 52, height: 52, borderRadius: 14, background: '#ECFDF5', color: '#10B981', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
                <Map size={24} />
              </div>
              <h3>Build</h3>
              <p>Follow a personalized roadmap with milestones to close your specific gaps — no generic advice.</p>
            </div>
            <div className="landing-step-arrow"><ChevronRight size={24} /></div>
            <div className="landing-step">
              <div style={{ width: 52, height: 52, borderRadius: 14, background: '#FEF3C7', color: '#F59E0B', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
                <FileText size={24} />
              </div>
              <h3>Launch</h3>
              <p>Evaluate your resume, review your readiness score, and know when you're ready to apply.</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── 4. CONCRETE EXAMPLE OUTPUT ── */}
      <section className="landing-features" style={{ paddingTop: 60, paddingBottom: 60 }}>
        <div className="landing-features-inner">
          <h2 className="landing-section-title">Here's what you'll actually see</h2>
          <p className="landing-section-subtitle" style={{ maxWidth: 560 }}>
            After completing your career analysis, the platform gives you a concrete status — not vague encouragement.
          </p>
          <div className="landing-preview-card" style={{ textAlign: 'left' }}>
            <div className="landing-preview-header">
              <div className="landing-preview-dots"><span /><span /><span /></div>
              <span className="landing-preview-label">Career Status — Example Output</span>
            </div>
            <div style={{ padding: '28px 28px 24px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
                <div style={{ width: 40, height: 40, borderRadius: '50%', background: '#FEF3C7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <AlertTriangle size={20} style={{ color: '#F59E0B' }} />
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '1.05rem', color: 'var(--text)' }}>Intermediate — 62% Readiness</div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>Target: Full Stack Developer</div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 20 }}>
                <div style={{ padding: '14px 16px', background: 'var(--surface)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--line)' }}>
                  <div style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>Primary Gap</div>
                  <div style={{ fontWeight: 700, fontSize: '0.95rem', color: '#EF4444', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <XCircle size={14} /> Node.js
                  </div>
                </div>
                <div style={{ padding: '14px 16px', background: 'var(--surface)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--line)' }}>
                  <div style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>Strongest Skill</div>
                  <div style={{ fontWeight: 700, fontSize: '0.95rem', color: '#22C55E', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <CheckCircle size={14} /> React
                  </div>
                </div>
              </div>

              <div style={{ padding: '14px 16px', background: '#EEF2FF', borderRadius: 'var(--radius-sm)', border: '1px solid rgba(79, 70, 229, 0.15)' }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 600, color: '#4F46E5', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>Your Next Step</div>
                <div style={{ fontWeight: 600, fontSize: '0.92rem', color: 'var(--text)' }}>
                  Complete the Node.js foundations milestone in your roadmap (Phase 1, Week 2)
                </div>
              </div>
            </div>
          </div>
          <p style={{ fontSize: '0.85rem', color: 'var(--muted)', marginTop: 20, fontStyle: 'italic' }}>
            This is example data. Your results are based on your actual skills, tests, and target role.
          </p>
        </div>
      </section>

      {/* ── 5. HOW IT WORKS — Simple Flow ── */}
      <section className="landing-how" id="how-it-works">
        <div className="landing-how-inner">
          <h2 className="landing-section-title">How it works</h2>
          <p className="landing-section-subtitle">Three steps. No courses. No guesswork.</p>
          <div className="landing-steps">
            <div className="landing-step">
              <div className="landing-step-number">1</div>
              <h3>Tell us your skills and target role</h3>
              <p>Declare what you know and what role you're aiming for. Take short assessments to verify your levels.</p>
            </div>
            <div className="landing-step-arrow"><ChevronRight size={24} /></div>
            <div className="landing-step">
              <div className="landing-step-number">2</div>
              <h3>Get your status and gaps</h3>
              <p>See your readiness score, skill gaps, and a personalized roadmap with concrete milestones.</p>
            </div>
            <div className="landing-step-arrow"><ChevronRight size={24} /></div>
            <div className="landing-step">
              <div className="landing-step-number">3</div>
              <h3>Follow the plan, track progress</h3>
              <p>Work through your roadmap. Upload your resume for evaluation. Watch your readiness score change.</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── 6. TRUST & CLARITY ── */}
      <section className="landing-proof" style={{ paddingTop: 80, paddingBottom: 80 }}>
        <div className="landing-proof-inner" style={{ maxWidth: 680 }}>
          <h2 className="landing-section-title" style={{ textAlign: 'center', marginBottom: 32 }}>Built on data, not opinions</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14, padding: '16px 20px', background: 'var(--card)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--line)' }}>
              <CheckCircle size={20} style={{ color: '#22C55E', flexShrink: 0, marginTop: 2 }} />
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--text)', marginBottom: 2 }}>Deterministic scoring</div>
                <div style={{ fontSize: '0.88rem', color: 'var(--muted)', lineHeight: 1.6 }}>Same inputs always produce the same scores. No randomness, no hidden algorithms, no AI hallucinations.</div>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14, padding: '16px 20px', background: 'var(--card)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--line)' }}>
              <CheckCircle size={20} style={{ color: '#22C55E', flexShrink: 0, marginTop: 2 }} />
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--text)', marginBottom: 2 }}>Verified skills, not self-reported claims</div>
                <div style={{ fontSize: '0.88rem', color: 'var(--muted)', lineHeight: 1.6 }}>Your skill levels are validated through structured assessments — not just what you say you know.</div>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14, padding: '16px 20px', background: 'var(--card)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--line)' }}>
              <CheckCircle size={20} style={{ color: '#22C55E', flexShrink: 0, marginTop: 2 }} />
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--text)', marginBottom: 2 }}>Personalized to your target role</div>
                <div style={{ fontSize: '0.88rem', color: 'var(--muted)', lineHeight: 1.6 }}>Gaps and roadmaps are specific to the job you're aiming for — not generic career advice.</div>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14, padding: '16px 20px', background: 'var(--card)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--line)' }}>
              <CheckCircle size={20} style={{ color: '#22C55E', flexShrink: 0, marginTop: 2 }} />
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--text)', marginBottom: 2 }}>No account required to explore</div>
                <div style={{ fontSize: '0.88rem', color: 'var(--muted)', lineHeight: 1.6 }}>You're reading this page without signing in. Create an account only when you're ready to start.</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 7. FINAL CTA ── */}
      <section className="landing-cta">
        <div className="landing-cta-inner">
          <Target size={32} style={{ color: '#818CF8' }} />
          <h2>Ready to find out where you stand?</h2>
          <p>It takes a few minutes to declare your skills and see your career status. No commitment required.</p>
          <Link to="/login" className="btn btn-primary btn-lg">
            Check Your Career Status <ArrowRight size={18} />
          </Link>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="landing-footer">
        <div className="landing-footer-inner">
          <div className="landing-footer-brand"><Target size={16} /><span>Career Intelligence Platform</span></div>
          <p>Discover → Build → Launch</p>
        </div>
      </footer>
    </div>
  );
}
