import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import {
  LayoutDashboard,
  Zap,
  Search,
  UserCircle,
  LogOut,
  Target,
  ExternalLink,
} from 'lucide-react';

export default function Sidebar({ isOpen, onClose }) {
  const { logoutUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logoutUser();
    navigate('/login');
  };

  const navItems = [
    { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/skills', icon: Zap, label: 'Skills' },
    { to: '/profile', icon: UserCircle, label: 'Profile' },
    { to: '/results', icon: Search, label: 'Gap Analysis' },
  ];

  const isActive = (path) => {
    if (path === '/dashboard') return location.pathname === '/dashboard';
    if (path === '/tests') return location.pathname.startsWith('/test');
    return location.pathname.startsWith(path);
  };

  return (
    <>
      <div
        className={`sidebar-overlay${isOpen ? ' open' : ''}`}
        onClick={onClose}
      />
      <aside className={`sidebar${isOpen ? ' open' : ''}`}>
        <div className="sidebar-brand">
          <div className="sidebar-brand-icon">
            <Target size={18} />
          </div>
          Skill Analysis
        </div>

        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={isActive(item.to) ? 'active' : ''}
              onClick={onClose}
            >
              <item.icon size={18} />
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <a href={import.meta.env.VITE_RESUME_APP_URL || 'http://localhost:3002'} className="sidebar-ext-link">
            <ExternalLink size={16} />
            <span>Resume Evaluation</span>
          </a>
          <a href={import.meta.env.VITE_CAREER_APP_URL || 'http://localhost:3001'} className="sidebar-ext-link">
            <ExternalLink size={16} />
            <span>Career Roadmap</span>
          </a>
          <button onClick={handleLogout}>
            <LogOut size={18} />
            Logout
          </button>
        </div>
      </aside>
    </>
  );
}
