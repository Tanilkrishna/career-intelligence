import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import {
  LayoutDashboard,
  Map,
  ShieldCheck,
  TrendingUp,
  UserCircle,
  ExternalLink,
  LogOut,
  Compass,
  X,
} from 'lucide-react';

export default function Sidebar({ isOpen, onClose }) {
  const { logoutUser } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logoutUser();
    navigate('/login');
  };

  const navItems = [
    { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard', end: true },
    { to: '/roadmap', icon: Map, label: 'Roadmap' },
    { to: '/readiness', icon: ShieldCheck, label: 'Readiness' },
    { to: '/progress', icon: TrendingUp, label: 'Progress' },
    { to: '/profile', icon: UserCircle, label: 'Profile' },
  ];

  return (
    <>
      <div
        className={`sidebar-overlay${isOpen ? ' open' : ''}`}
        onClick={onClose}
      />
      <aside className={`sidebar${isOpen ? ' open' : ''}`}>
        <div className="sidebar-brand">
          <div className="sidebar-brand-icon">
            <Compass size={18} />
          </div>
          <span>CareerPath</span>
          <button className="sidebar-close-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav">
          {navItems.map(({ to, icon: Icon, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => isActive ? 'active' : ''}
              onClick={onClose}
            >
              <Icon size={18} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <a
            href={import.meta.env.VITE_RESUME_APP_URL || 'http://localhost:3002'}
            className="sidebar-ext-link"
          >
            <ExternalLink size={16} />
            <span>Resume Evaluation</span>
          </a>
          <a
            href={import.meta.env.VITE_SKILL_APP_URL || 'http://localhost:3000'}
            className="sidebar-ext-link"
          >
            <ExternalLink size={16} />
            <span>Skill Analysis</span>
          </a>
          <button onClick={handleLogout}>
            <LogOut size={16} />
            <span>Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
}
