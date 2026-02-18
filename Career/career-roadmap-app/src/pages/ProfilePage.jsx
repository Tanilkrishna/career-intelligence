import { useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import TopHeader from '../components/layout/TopHeader';
import ProfileSetup from '../components/profile/ProfileSetup';
import { ArrowLeft, CheckCircle, Target, Briefcase, FolderKanban, FileText } from 'lucide-react';

export default function ProfilePage() {
  const { setSidebarOpen } = useOutletContext();
  const [savedProfile, setSavedProfile] = useState(null);

  return (
    <>
      <TopHeader title="Career Profile" onMenuClick={() => setSidebarOpen(true)} />
      <div className="container">
        <div className="page-header">
          <h1>Career Profile</h1>
          <p className="page-subtitle">Configure your career goals and preferences</p>
        </div>

        <ProfileSetup onSaved={(data) => setSavedProfile(data)} />

        {savedProfile && (
          <div className="card profile-summary-card">
            <div className="card-title">
              <CheckCircle size={18} style={{ color: 'var(--success)', marginRight: 6 }} />
              Profile Summary
            </div>
            <div className="profile-summary-grid">
              <div className="profile-summary-item">
                <Target size={16} style={{ color: 'var(--primary)' }} />
                <div>
                  <span className="profile-summary-label">Target Role</span>
                  <span className="profile-summary-value">
                    {savedProfile.targetRole?.title || savedProfile.targetRole?.name || savedProfile.targetRoleId || 'Set'}
                  </span>
                </div>
              </div>
              <div className="profile-summary-item">
                <Briefcase size={16} style={{ color: 'var(--primary)' }} />
                <div>
                  <span className="profile-summary-label">Experience</span>
                  <span className="profile-summary-value">{savedProfile.yearsExperience || 0} years</span>
                </div>
              </div>
              <div className="profile-summary-item">
                <FolderKanban size={16} style={{ color: 'var(--primary)' }} />
                <div>
                  <span className="profile-summary-label">Projects</span>
                  <span className="profile-summary-value">{savedProfile.projectCount || 0}</span>
                </div>
              </div>
              <div className="profile-summary-item">
                <FileText size={16} style={{ color: 'var(--primary)' }} />
                <div>
                  <span className="profile-summary-label">Resume Quality</span>
                  <span className="profile-summary-value">{savedProfile.resumeQuality || 0}/10</span>
                </div>
              </div>
            </div>
          </div>
        )}

        <div style={{ marginTop: 20 }}>
          <Link to="/dashboard" className="btn btn-secondary">
            <ArrowLeft size={16} /> Back to Dashboard
          </Link>
        </div>
      </div>
    </>
  );
}
