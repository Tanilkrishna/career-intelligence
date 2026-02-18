import { useState, useEffect } from 'react';
import { createCareerProfile, getCareerProfile } from '../../api/careerApi';
import RoleSelector from './RoleSelector';
import { Save, CheckCircle } from 'lucide-react';

export default function ProfileSetup({ onSaved }) {
  const [targetRole, setTargetRole] = useState('');
  const [yearsExperience, setYearsExperience] = useState(0);
  const [projectCount, setProjectCount] = useState(0);
  const [resumeQuality, setResumeQuality] = useState(5);
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const [existingProfile, setExistingProfile] = useState(null);

  useEffect(() => {
    getCareerProfile()
      .then((res) => {
        const p = res.data;
        if (p) {
          setExistingProfile(p);
          setTargetRole(p.targetRoleId || p.targetRole?._id || p.targetRole || '');
          setYearsExperience(p.yearsExperience || 0);
          setProjectCount(p.projectCount || 0);
          setResumeQuality(p.resumeQualityScore || 5);
        }
      })
      .catch(() => {
        // No profile yet
      });
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaved(false);
    setLoading(true);
    try {
      const res = await createCareerProfile({
        targetRoleId: targetRole,
        yearsExperience: Number(yearsExperience),
        projectCount: Number(projectCount),
        resumeQualityScore: Number(resumeQuality),
      });
      setExistingProfile(res.data);
      setSaved(true);
      if (onSaved) onSaved(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save career profile.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card">
      <div className="card-title">
        {existingProfile ? 'Update Career Profile' : 'Set Up Career Profile'}
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {saved && (
        <div className="alert alert-success">
          <CheckCircle size={16} style={{ marginRight: 6, verticalAlign: 'middle' }} />
          Career profile saved successfully!
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <RoleSelector value={targetRole} onChange={setTargetRole} />

        <div className="form-group">
          <label htmlFor="yearsExperience">Years of Experience</label>
          <input
            id="yearsExperience"
            type="number"
            min="0"
            max="50"
            value={yearsExperience}
            onChange={(e) => setYearsExperience(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label htmlFor="projectCount">Number of Projects</label>
          <input
            id="projectCount"
            type="number"
            min="0"
            max="200"
            value={projectCount}
            onChange={(e) => setProjectCount(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label htmlFor="resumeQuality">
            Resume Quality ({resumeQuality}/10)
          </label>
          <input
            id="resumeQuality"
            type="range"
            min="1"
            max="10"
            value={resumeQuality}
            onChange={(e) => setResumeQuality(e.target.value)}
            className="range-slider"
          />
          <div className="range-labels">
            <span>1 - Poor</span>
            <span>10 - Excellent</span>
          </div>
        </div>

        <button type="submit" className="btn btn-primary" disabled={loading || !targetRole}>
          <Save size={16} />
          {loading ? 'Saving...' : existingProfile ? 'Update Profile' : 'Save Profile'}
        </button>
      </form>
    </div>
  );
}
