import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export default function PublicLayout() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}>
        <div className="spinner" />
      </div>
    );
  }

  if (user) {
    window.location.href = (import.meta.env.VITE_SKILL_APP_URL || 'http://localhost:3000') + '/dashboard';
    return null;
  }

  return <Outlet />;
}
