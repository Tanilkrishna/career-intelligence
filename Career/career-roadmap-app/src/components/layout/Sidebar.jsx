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
  Zap,
  Search,
  FileText,
  History,
} from 'lucide-react';
import { getAppNavItems } from '../../utils/clarity';

export default function Sidebar({ isOpen, onClose }) {
  const { logoutUser } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logoutUser();
    navigate('/login');
  };

  const ICON_MAP = {
    FileText, Zap, Search, UserCircle, Map, TrendingUp, ShieldCheck, History,
  };

  const APP_URLS = {
    skill: import.meta.env.VITE_SKILL_APP_URL || 'http://localhost:3000',
    career: '',
    resume: import.meta.env.VITE_RESUME_APP_URL || 'http://localhost:3002',
  };

  const { internal, external } = getAppNavItems('career');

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
            <Compass size={18} />
          </div>
          <span>Build — Career Roadmap</span>
          <button className="sidebar-close-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav">
          <NavLink
            to="/dashboard"
            end
            className={({ isActive }) => isActive ? 'active' : ''}
            onClick={onClose}
          >
            <LayoutDashboard size={18} />
            <span>Dashboard</span>
          </NavLink>

          {Object.entries(pillarGroups).map(([pillar, items]) => (
            <div key={pillar}>
              <div style={{ fontSize: '0.68rem', fontWeight: 600, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.05em', padding: '12px 16px 4px', opacity: 0.7 }}>
                {pillar}
              </div>
              {items.map((item) => {
                const Icon = ICON_MAP[item.icon] || Map;
                return (
                  <NavLink
                    key={item.route}
                    to={item.route}
                    className={({ isActive }) => isActive ? 'active' : ''}
                    onClick={onClose}
                  >
                    <Icon size={18} />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <a href={APP_URLS.skill + '/dashboard'} className="sidebar-ext-link" style={{ fontWeight: 600, color: 'var(--primary, #4F46E5)' }}>
            <LayoutDashboard size={16} />
            <span>Back to Career Analysis</span>
          </a>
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
            <LogOut size={16} />
            <span>Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
}
