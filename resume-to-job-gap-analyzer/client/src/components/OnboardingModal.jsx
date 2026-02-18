import { ClipboardList, GraduationCap, Target, Sparkles } from 'lucide-react';

function OnboardingModal({ isOpen, onDismiss, onStart }) {
  if (!isOpen) return null;

  const steps = [
    {
      icon: <ClipboardList size={24} strokeWidth={1.8} />,
      title: 'Declare Your Skills',
      description: 'List the skills you believe you have and rate your confidence level.',
    },
    {
      icon: <GraduationCap size={24} strokeWidth={1.8} />,
      title: 'Verify Your Level',
      description: 'Take short assessments to validate and benchmark your abilities.',
    },
    {
      icon: <Target size={24} strokeWidth={1.8} />,
      title: 'Match to Roles',
      description: 'See how close you are to real job roles and where to improve.',
    },
  ];

  return (
    <div className="onboarding-overlay" role="dialog" aria-modal="true" aria-labelledby="onboarding-title">
      <div className="onboarding-modal card" style={{
        background: '#FFFFFF',
        border: '1px solid #E5E7EB',
        borderRadius: '16px',
        padding: '2.5rem',
        maxWidth: '540px',
        width: '100%',
        color: '#0F172A',
        boxShadow: '0 24px 48px rgba(0, 0, 0, 0.12)',
      }}>
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '56px',
            height: '56px',
            borderRadius: '14px',
            background: '#2563EB',
            marginBottom: '1rem',
          }}>
            <Sparkles size={28} color="#fff" strokeWidth={1.8} />
          </div>
          <h2 id="onboarding-title" style={{
            color: '#0F172A',
            fontSize: '1.5rem',
            fontWeight: 700,
            margin: '0 0 0.5rem 0',
          }}>
            Welcome to Career Intelligence
          </h2>
          <p style={{
            color: '#6B7280',
            fontSize: '0.95rem',
            margin: 0,
          }}>
            Start here — three steps to career readiness
          </p>
        </div>

        <ol style={{
          listStyle: 'none',
          padding: 0,
          margin: '0 0 2rem 0',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.75rem',
        }}>
          {steps.map((step, index) => (
            <li key={index} style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '1rem',
              padding: '1rem',
              borderRadius: '12px',
              background: '#F7F9FC',
              border: '1px solid #E5E7EB',
            }}>
              <div style={{ flexShrink: 0, position: 'relative' }}>
                <div style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '10px',
                  background: '#EFF6FF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#2563EB',
                }}>
                  {step.icon}
                </div>
                <span style={{
                  position: 'absolute',
                  top: '-6px',
                  right: '-6px',
                  width: '20px',
                  height: '20px',
                  borderRadius: '50%',
                  background: '#2563EB',
                  color: '#fff',
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                  {index + 1}
                </span>
              </div>
              <div>
                <div style={{
                  color: '#0F172A',
                  fontWeight: 600,
                  fontSize: '0.95rem',
                  marginBottom: '0.25rem',
                }}>
                  {step.title}
                </div>
                <div style={{
                  color: '#6B7280',
                  fontSize: '0.85rem',
                  lineHeight: 1.5,
                }}>
                  {step.description}
                </div>
              </div>
            </li>
          ))}
        </ol>

        <div style={{
          display: 'flex',
          justifyContent: 'flex-end',
          gap: '0.75rem',
        }}>
          <button
            type="button"
            className="btn btn-outline"
            onClick={onDismiss}
          >
            Skip for now
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={onStart}
          >
            Get Started
          </button>
        </div>
      </div>
    </div>
  );
}

export default OnboardingModal;
