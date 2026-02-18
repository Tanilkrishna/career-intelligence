import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { Menu } from 'lucide-react';

export default function TopHeader({ title, onMenuClick }) {
  const { user } = useAuth();
  const displayName = user?.name || (user?.email ? user.email.split('@')[0] : 'User');
  const initials = displayName.slice(0, 2).toUpperCase();

  return (
    <header className="top-header">
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <button
          className="mobile-menu-btn"
          onClick={onMenuClick}
          aria-label="Open menu"
        >
          <Menu size={20} />
        </button>
        <span className="top-header-left">{title || 'Career Roadmap'}</span>
      </div>
      <Link to="/profile" style={{ display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer' }}>
        <span className="top-header-greeting">Hi, {displayName}!</span>
        <div className="top-header-avatar">{initials}</div>
      </Link>
    </header>
  );
}
