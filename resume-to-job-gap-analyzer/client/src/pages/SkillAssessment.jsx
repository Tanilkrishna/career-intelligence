import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { getBadgeClass } from '../utils/helpers';
import { Plus, BookOpen, ShieldCheck, ArrowRight } from 'lucide-react';

const SkillAssessment = () => {
  const [availableSkills, setAvailableSkills] = useState([]);
  const [userSkills, setUserSkills] = useState([]);
  const [selectedSkillId, setSelectedSkillId] = useState('');
  const [claimedLevel, setClaimedLevel] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fetchData = async () => {
    setLoading(true);
    try {
      const [skillsRes, userSkillsRes] = await Promise.all([
        api.get('/skills'),
        api.get('/skills/user'),
      ]);
      setAvailableSkills(skillsRes.data);
      setUserSkills(userSkillsRes.data);
    } catch (err) {
      setError('We couldn\'t load your skills. Please check your connection and refresh the page.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleDeclare = async (e) => {
    e.preventDefault();
    if (!selectedSkillId || !claimedLevel) return;

    setSubmitting(true);
    setError('');
    setSuccess('');

    try {
      await api.post('/skills/declare', {
        skillId: selectedSkillId,
        claimedLevel,
      });
      setSuccess('Skill declared successfully!');
      setSelectedSkillId('');
      setClaimedLevel('');
      const res = await api.get('/skills/user');
      setUserSkills(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to declare skill.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container">
      <div className="section-title-row">
        <h1 className="section-title"><BookOpen size={24} /> Skill Assessment</h1>
      </div>
      <p className="helper-text mb-2">You can edit skills anytime. Start with what you currently believe you know.</p>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      {loading ? (
        <p>Loading skills...</p>
      ) : (
        <>
          <div className="card">
            <h2 className="card-title"><Plus size={18} /> Declare a Skill</h2>
            <form onSubmit={handleDeclare}>
              <div className="grid-2">
                <div className="form-group">
                  <label htmlFor="skill">Skill</label>
                  <select
                    id="skill"
                    value={selectedSkillId}
                    onChange={(e) => setSelectedSkillId(e.target.value)}
                  >
                    <option value="">-- Select a skill --</option>
                    {availableSkills.map((skill) => (
                      <option key={skill._id} value={skill._id}>
                        {skill.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label htmlFor="level">Claimed Level</label>
                  <select
                    id="level"
                    value={claimedLevel}
                    onChange={(e) => setClaimedLevel(e.target.value)}
                  >
                    <option value="">-- Select level --</option>
                    <option value="beginner">Beginner</option>
                    <option value="intermediate">Intermediate</option>
                    <option value="advanced">Advanced</option>
                  </select>
                </div>
              </div>
              <button
                type="submit"
                className="btn btn-primary cta-with-arrow"
                disabled={!selectedSkillId || !claimedLevel || submitting}
              >
                {submitting ? 'Declaring...' : 'Declare Skill'}
              </button>
            </form>
            <p className="helper-text mt-2">This is a starting point. Your verified level is determined by tests.</p>
          </div>

          <section className="mt-2">
            <div className="card">
              <h2 className="card-title"><ShieldCheck size={18} /> My Declared Skills</h2>
              {userSkills.length === 0 ? (
                <div className="text-center">
                  <p>You have not declared skills yet. Add one above.</p>
                </div>
              ) : (
                <div className="skill-list">
                  {userSkills.map((userSkill) => (
                    <div key={userSkill._id} className="skill-row">
                      <div className="skill-row-left">
                        <span className="list-dot" />
                        <span className="skill-name">{userSkill.skillId?.name || 'Unknown Skill'}</span>
                        <span className={getBadgeClass(userSkill.claimedLevel)}>
                          {userSkill.claimedLevel}
                        </span>
                        <span className={getBadgeClass(userSkill.verifiedLevel)}>
                          {userSkill.verifiedLevel === 'unverified' || !userSkill.verifiedLevel ? 'Not tested' : userSkill.verifiedLevel}
                        </span>
                      </div>
                      {userSkill.skillId?._id && (
                        <Link to={`/test/${userSkill.skillId._id}`} className="btn btn-secondary cta-with-arrow">
                          Take Test <ArrowRight size={14} />
                        </Link>
                      )}
                    </div>
                  ))}
                </div>
              )}
              <p className="helper-text mt-2">Retaking tests is allowed and helps improve accuracy over time.</p>
            </div>
          </section>
        </>
      )}
    </div>
  );
};

export default SkillAssessment;
