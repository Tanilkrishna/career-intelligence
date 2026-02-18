import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { LayoutDashboard, History, ExternalLink, LogOut, FileText, X } from 'lucide-react';

export default function Sidebar({ isOpen, onClose }) {
  const { logoutUser } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logoutUser();
    navigate('/login');
  };

  const navItems = [
    { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard', end: true },
    { to: '/history', icon: History, label: 'History' },
  ];

  return (
    <>
      <div className={`sidebar-overlay${isOpen ? ' open' : ''}`} onClick={onClose} />
      <aside className={`sidebar${isOpen ? ' open' : ''}`}>
        <div className="sidebar-brand">
          <div className="sidebar-brand-icon"><FileText size={18} /></div>
          <span>Resume Check</span>
          <button className="sidebar-close-btn" onClick={onClose}><X size={18} /></button>
        </div>
        <nav className="sidebar-nav">
          {navItems.map(({ to, icon: Icon, label, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => isActive ? 'active' : ''} onClick={onClose}>
              <Icon size={18} /><span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <a href={import.meta.env.VITE_SKILL_APP_URL || 'http://localhost:3000'} className="sidebar-ext-link">
            <ExternalLink size={16} /><span>Skill Analysis</span>
          </a>
          <a href={import.meta.env.VITE_CAREER_APP_URL || 'http://localhost:3001'} className="sidebar-ext-link">
            <ExternalLink size={16} /><span>Career Roadmap</span>
          </a>
          <button onClick={handleLogout}><LogOut size={16} /><span>Logout</span></button>
        </div>
      </aside>
    </>
  );
}
