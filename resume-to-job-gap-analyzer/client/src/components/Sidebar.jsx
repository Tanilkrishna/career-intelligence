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
  FileText,
  Map,
  TrendingUp,
  ShieldCheck,
  History,
} from 'lucide-react';
import { getAppNavItems } from '../utils/clarity';

export default function Sidebar({ isOpen, onClose }) {
  const { logoutUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logoutUser();
    navigate('/login');
  };

  const ICON_MAP = {
    FileText, Zap, Search, UserCircle, Map, TrendingUp, ShieldCheck, History,
  };

  const APP_URLS = {
    skill: '',
    career: import.meta.env.VITE_CAREER_APP_URL || 'http://localhost:3001',
    resume: import.meta.env.VITE_RESUME_APP_URL || 'http://localhost:3002',
  };

  const { internal, external } = getAppNavItems('skill');

  const isActive = (path) => {
    if (path === '/dashboard') return location.pathname === '/dashboard';
    return location.pathname.startsWith(path);
  };

  // Group internal items by pillar
  const pillarGroups = {};
  for (const item of internal) {
    if (!pillarGroups[item.pillar]) pillarGroups[item.pillar] = [];
    pillarGroups[item.pillar].push(item);
  }

  // Group external items by pillar
  const externalGroups = {};
  for (const item of external) {
    if (!externalGroups[item.pillar]) externalGroups[item.pillar] = [];
    externalGroups[item.pillar].push(item);
  }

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
          Career Intelligence
        </div>

        <nav className="sidebar-nav">
          <Link
            to="/dashboard"
            className={isActive('/dashboard') ? 'active' : ''}
            onClick={onClose}
          >
            <LayoutDashboard size={18} />
            Dashboard
          </Link>

          {Object.entries(pillarGroups).map(([pillar, items]) => (
            <div key={pillar}>
              <div style={{ fontSize: '0.68rem', fontWeight: 600, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.05em', padding: '12px 16px 4px', opacity: 0.7 }}>
                {pillar}
              </div>
              {items.map((item) => {
                const Icon = ICON_MAP[item.icon] || Zap;
                return (
                  <Link
                    key={item.route}
                    to={item.route}
                    className={isActive(item.route) ? 'active' : ''}
                    onClick={onClose}
                  >
                    <Icon size={18} />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-bottom">
          {Object.entries(externalGroups).map(([pillar, items]) =>
            items.map((item) => {
              const Icon = ICON_MAP[item.icon] || ExternalLink;
              return (
                <a key={item.route} href={`${APP_URLS[item.app]}${item.route}`} className="sidebar-ext-link">
                  <Icon size={16} />
                  <span>{item.label}</span>
                </a>
              );
            })
          )}
          <button onClick={handleLogout}>
            <LogOut size={18} />
            Logout
          </button>
        </div>
      </aside>
    </>
  );
}
