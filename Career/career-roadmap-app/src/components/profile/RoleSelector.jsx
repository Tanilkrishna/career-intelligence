import { useState, useEffect } from 'react';
import { getJobRoles } from '../../api/careerApi';

export default function RoleSelector({ value, onChange }) {
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    getJobRoles()
      .then((res) => {
        const data = res.data;
        setRoles(Array.isArray(data) ? data : data.roles || []);
      })
      .catch((err) => {
        console.error('Failed to load roles:', err);
        setError('Could not load job roles.');
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="form-group">
        <label>Target Role</label>
        <select disabled>
          <option>Loading roles...</option>
        </select>
      </div>
    );
  }

  if (error) {
    return (
      <div className="form-group">
        <label>Target Role</label>
        <select disabled>
          <option>{error}</option>
        </select>
      </div>
    );
  }

  return (
    <div className="form-group">
      <label htmlFor="targetRole">Target Role</label>
      <select
        id="targetRole"
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="">Select a role...</option>
        {roles.map((role) => (
          <option key={role._id || role.id} value={role._id || role.id}>
            {role.roleName || role.title || role.name}
          </option>
        ))}
      </select>
    </div>
  );
}
