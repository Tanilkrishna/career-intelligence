import { useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import api from '../services/api';
import { Pencil, Save } from 'lucide-react';

const Profile = () => {
  const { user, setUser } = useAuth();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user?.name || '');
  const [location, setLocation] = useState(user?.location || '');
  const [role, setRole] = useState(user?.role || '');
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  const displayName = user?.name || user?.email?.split('@')[0] || 'User';
  const initials = displayName.slice(0, 2).toUpperCase();

  const completionFields = [user?.name, user?.email, user?.location, user?.role];
  const filled = completionFields.filter(Boolean).length;
  const completionPct = Math.round((filled / completionFields.length) * 100);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const res = await api.put('/auth/profile', {
        name: name.trim(),
        location: location.trim(),
        role: role.trim(),
      });
      setUser(res.data);
      setSuccess('Profile updated successfully.');
      setEditing(false);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = () => {
    setName(user?.name || '');
    setLocation(user?.location || '');
    setRole(user?.role || '');
    setEditing(true);
    setSuccess('');
    setError('');
  };

  return (
    <div className="container">
      <div className="page-header">
        <h1>Profile</h1>
      </div>

      {success && <div className="alert alert-success">{success}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <div className="profile-hero-card">
        <div className="profile-hero-top">
          <div className="profile-hero-info">
            <div className="profile-hero-avatar">{initials}</div>
            <div>
              <h2 className="profile-hero-name">{displayName}</h2>
              <p className="profile-hero-email">{user?.email}</p>
              {user?.role && <span className="profile-role-badge">{user.role}</span>}
            </div>
          </div>
          <button className="btn btn-primary" onClick={handleEdit} type="button">
            <Pencil size={14} /> Edit
          </button>
        </div>
        <div className="profile-completion">
          <div className="profile-completion-header">
            <span>Profile Completion</span>
            <span className="profile-completion-pct">{completionPct}%</span>
          </div>
          <div className="profile-completion-track">
            <div className="profile-completion-fill" style={{ width: `${completionPct}%` }} />
          </div>
        </div>
      </div>

      <form onSubmit={handleSave}>
        <div className="card">
          <h3 className="profile-section-title">Personal Information</h3>
          <div className="profile-form-grid">
            <div className="form-group">
              <label>Full Name</label>
              <input
                type="text"
                value={editing ? name : (user?.name || '')}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your name"
                disabled={!editing}
              />
            </div>
            <div className="form-group">
              <label>Email Address</label>
              <input
                type="email"
                value={user?.email || ''}
                disabled
                className="profile-input-disabled"
              />
            </div>
            <div className="form-group">
              <label>Role</label>
              <input
                type="text"
                value={editing ? role : (user?.role || '')}
                onChange={(e) => setRole(e.target.value)}
                placeholder="e.g. Full Stack Developer"
                disabled={!editing}
              />
            </div>
            <div className="form-group">
              <label>Location</label>
              <input
                type="text"
                value={editing ? location : (user?.location || '')}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. San Francisco, CA"
                disabled={!editing}
              />
            </div>
          </div>
          {editing && (
            <div style={{ marginTop: 16 }}>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                <Save size={14} />
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          )}
        </div>
      </form>
    </div>
  );
};

export default Profile;
