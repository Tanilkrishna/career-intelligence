import { capture } from '../services/posthog.js';
import { resetUser } from '../services/posthog';
import WorkspaceSearch from '../components/WorkspaceSearch';
import { Brand, Theme } from '../Experience';
import React, { useState, useEffect } from 'react';
import { Outlet, Link, useLocation, Navigate } from 'react-router-dom';
import { useToast } from '../components/ToastProvider';
import { Compass, ShieldCheck, Sparkles, Search, Bookmark, ClipboardCheck, LayoutDashboard, Target, Briefcase, Settings, LogOut, Menu, X } from 'lucide-react';
import MaintenanceBanner from '../components/MaintenanceBanner';
import apiClient from '../services/api/client';

const DashboardLayout = ({children}) => {
  const location = useLocation();
  const [narrow, setNarrow] = useState(()=>localStorage.getItem('compact-nav')==='yes');
  const [activeJob, setActiveJob] = useState(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [serviceStatus, setServiceStatus] = useState({ type: 'info', message: '' });
  const toast = useToast();
  const [compact,setCompact] = useState(()=>window.matchMedia('(max-width:1023px)').matches);
  useEffect(()=>{
    const media = window.matchMedia('(max-width:1023px)');
    const resize = () => {setCompact(media.matches); setIsSidebarOpen(false);};
    const escape = e => { if (e.key==='Escape' && isSidebarOpen) {
      setIsSidebarOpen(false);
      requestAnimationFrame(()=>document.getElementById('menu-toggle')?.focus());
    }};
    if (isSidebarOpen) document.getElementById('menu-close')?.focus();
    media.addEventListener('change',resize);
    document.addEventListener('keydown',escape);
    return ()=>{ media.removeEventListener('change',resize); document.removeEventListener('keydown',escape); };
  },[isSidebarOpen]);
  useEffect(()=>{
    setIsSidebarOpen(false);
    if(!location.hash) document.querySelector('.pageCanvas')?.parentElement.scrollTo(0,0);
  },[location.pathname]);

  useEffect(() => {
    const checkHealth = async () => {
      try {
        await apiClient.get('/health');
        setServiceStatus({ type: 'info', message: '' }); // Clear message if OK
      } catch (err) {
        if (err.message.includes('buffering timed out') || !err.response) {
          setServiceStatus({ 
            type: 'warning', 
            message: 'We’re warming things up—analysis may take a bit longer today.' 
          });
        }
      }
    };

    checkHealth();
    const interval = setInterval(checkHealth, 30000); // Check every 30s
    return () => clearInterval(interval);
  }, []);

  const navItems = [
    { group: 'Workspace', icon: LayoutDashboard, label: 'Overview', path: '/dashboard' },
    { icon: Search, label: 'Find jobs', path: '/jobs' },
    { icon: Bookmark, label: 'Applications', path: '/dashboard/tracker' },
    { group: 'Preparation', icon: Compass, label: 'Company research', path: '/research' },
    { icon: Briefcase, label: 'Job match', path: '/dashboard/gaps' },
    { icon: ClipboardCheck, label: 'Assessments', path: '/dashboard/assessments' },
    { icon: Target, label: 'Readiness', path: '/dashboard/readiness' },
    { icon: Sparkles, label: 'Recommendations', path: '/dashboard/recommendations' },
    { group: 'Account', icon: ShieldCheck, label: 'Hiring & access', path: '/access' },
    { icon: Settings, label: 'Settings', path: '/dashboard/settings' },
  ];

  const userStr = localStorage.getItem('user');
  const [user, setUser] = useState(() => userStr ? JSON.parse(userStr) : null);
  function updateRole(targetRole) {
    const next = { ...user, targetRole };
    localStorage.setItem("user", JSON.stringify(next));
    setUser(next);
  }

  if (user && !user.targetRole) {
    return <Navigate to={location.pathname === '/dashboard' ? '/onboarding' : '/onboarding?next=' + encodeURIComponent(location.pathname)} replace />;
  }

  const handleLogout = async () => {
    try {
      await apiClient.post('/auth/logout');
    } catch (err) {
      console.error('Logout API failed:', err);
    } finally {
      sessionStorage.removeItem('companyJob');
      localStorage.removeItem('token');
      capture('user_logged_out');
      resetUser();
      localStorage.removeItem('user');
      window.location.href = '/login?logout=1';
    }
  };

  const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);

  return (
    <div data-rail={narrow && !compact ? "compact" : "full"} className="deskRoot flex h-screen bg-gray-900 text-white font-sans overflow-hidden">
      {/* Mobile Overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={toggleSidebar}
        />
      )}

      {/* Sidebar */}
      <aside id="workspace-nav" inert={compact && !isSidebarOpen} className={`
        fixed inset-y-0 left-0 z-50 w-64 bg-gray-800 border-r border-gray-700 flex flex-col transition-transform duration-300 ease-in-out
        lg:translate-x-0 lg:static lg:inset-0
        ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className="p-6 flex items-center justify-between">
          <Brand/>
          <button id="menu-close" aria-label="Close navigation" onClick={toggleSidebar} className="lg:hidden text-gray-400 hover:text-white">
            <X size={24} />
          </button>
        </div>
        
        <nav className="flex-1 px-4 py-4 space-y-2 overflow-y-auto">
          {navItems.map((item) => (
            <React.Fragment key={item.path}>
            {item.group && <span className="navGroup">{item.group}</span>}
            <Link
              title={item.label} aria-label={item.label} to={item.path} aria-current={location.pathname===item.path?'page':undefined}
              onClick={() => setIsSidebarOpen(false)}
              className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors ${
                location.pathname === item.path 
                  ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30' 
                  : 'text-gray-400 hover:bg-gray-700/50 hover:text-gray-200'
              }`}
            >
              <item.icon size={20} />
              <span className="font-medium">{item.label}</span>
            </Link>
            </React.Fragment>
          ))}
        </nav>

        <div className="p-4 border-t border-gray-700">
          <button 
            aria-label="Logout" title="Logout" onClick={handleLogout}
            className="flex items-center space-x-3 text-gray-400 hover:text-red-400 w-full px-4 py-2 transition-colors"
          >
            <LogOut size={20} />
            <span className="font-medium">Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main inert={compact && isSidebarOpen} className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <MaintenanceBanner type={serviceStatus.type} message={serviceStatus.message} />
        {/* Topbar */}
        <header className="h-16 bg-gray-800 border-b border-gray-700 flex items-center justify-between px-4 lg:px-8 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button 
              id="menu-toggle" aria-label="Open navigation" aria-expanded={isSidebarOpen} aria-controls="workspace-nav" onClick={toggleSidebar}
              className="lg:hidden p-2 text-gray-400 hover:bg-gray-700 rounded-lg"
            >
              <Menu size={24} />
            </button>
            <button className="railToggle" onClick={()=>{
              localStorage.setItem('compact-nav', narrow?'no':'yes');
              setNarrow(!narrow);
            }} aria-controls="workspace-nav" aria-expanded={!narrow} aria-label={narrow?'Expand sidebar':'Collapse sidebar'}>
              <Menu size={19}/>
            </button>
            <h2 className="text-base lg:text-lg font-semibold truncate">
              {navItems.find(i => i.path === location.pathname)?.label || 'Dashboard'}
            </h2>
          </div>
          <div className="flex items-center gap-3 min-w-0">
            <WorkspaceSearch items={navItems}/><Theme/><div className="hidden sm:block text-right">
              <p className="text-sm font-medium text-gray-200 truncate max-w-44">{user?.email?.split('@')?.[0] || 'User'}</p>
              <p className="text-xs text-gray-400 capitalize">{user?.targetRole?.replace('-', ' ') || 'Developer'}</p>
            </div>
            <div className="w-8 h-8 lg:w-10 lg:h-10 rounded-full bg-gradient-to-r from-purple-500 to-blue-500 flex items-center justify-center text-sm font-bold shadow-lg border border-white/10">
              {user?.email?.substring(0, 2).toUpperCase() || 'UI'}
            </div>
          </div>
        </header>

        {/* Dynamic Outlet */}
        <div className="flex-1 overflow-auto p-4 lg:p-8 relative">
          <div key={location.pathname} className="max-w-7xl mx-auto pageCanvas">
            {children || <Outlet context={{ activeJob, setActiveJob, updateRole }} />}
          </div>
        </div>
        {compact && <nav aria-label="Quick access" className="dock">
          {navItems.filter(item=>['/dashboard','/jobs','/dashboard/tracker','/dashboard/readiness'].includes(item.path)).map(({path,icon:Icon,label})=>
            <Link key={path} aria-current={location.pathname===path?'page':undefined} to={path}><Icon size={19}/>{label}</Link>)}
        </nav>}
      </main>
    </div>
  );
};

export default DashboardLayout;
