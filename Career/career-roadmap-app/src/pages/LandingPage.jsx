import { useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';

export default function LandingPage() {
  const { loading } = useAuth();

  useEffect(() => {
    if (!loading) {
      const discoveryUrl = import.meta.env.VITE_SKILL_APP_URL || 'http://localhost:3000';
      window.location.href = discoveryUrl;
    }
  }, [loading]);

  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}>
      <div className="spinner" />
    </div>
  );
}
