import { useState } from 'react';
import { Link, Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import Sidebar from '../components/Sidebar';
import LoadingScreen from '../components/LoadingScreen';
import { Menu } from 'lucide-react';

export default function ProtectedLayout() {
  const { user, loading } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (loading) return <LoadingScreen />;
  if (!user) return <Navigate to="/login" replace />;

  const displayName = user.name || (user.email ? user.email.split('@')[0] : 'User');

  const initials = displayName.slice(0, 2).toUpperCase();

  return (
    <div className="app-shell">
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />
      <div className="app-main">
        <header className="top-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button
              className="mobile-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={20} />
            </button>
            <span className="top-header-left">{displayName}</span>
          </div>
          <Link to="/profile" style={{ display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer' }}>
            <span className="top-header-greeting">Hi, {displayName}!</span>
            <div className="top-header-avatar">{initials}</div>
          </Link>
        </header>
        <Outlet />
      </div>
    </div>
  );
}
