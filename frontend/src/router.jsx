import { Frame, Recovery, Loading } from './components/Frame';
import React from 'react';
import { createBrowserRouter, RouterProvider, Navigate, useLocation } from 'react-router-dom';
import { currentUser, loginPath, workspace } from './navigation';
import App from './App';
import api from './services/api/client';
const Tracker = React.lazy(() => import('./pages/Tracker'));
const Policy = React.lazy(() => import('./pages/Policy'));
const Hiring = React.lazy(() => import('./pages/Hiring'));

const Jobs = React.lazy(() => import('./pages/Jobs'));
const Company = React.lazy(() => import('./pages/Company'));
const Readiness = React.lazy(() => import('./pages/Readiness'));
const Privacy = React.lazy(() => import('./pages/Privacy'));
const JobMatch = React.lazy(() => import('./pages/JobMatch'));
const Assessments = React.lazy(() => import('./pages/Assessments'));
const DashboardLayout = React.lazy(() => import('./layouts/DashboardLayout'));
const Dashboard = React.lazy(() => import('./pages/Dashboard'));
const Recommendations = React.lazy(() => import('./pages/Recommendations'));
const Login = React.lazy(() => import('./pages/Login'));
const Register = React.lazy(() => import('./pages/Register'));
const Onboarding = React.lazy(() => import('./pages/Onboarding'));
const PublicProfile = React.lazy(() => import('./components/PublicProfile'));

// Simple wrapper to guard protected routes
const ProtectedRoute = ({ children, role = "candidate" }) => {
  const { pathname } = useLocation();
  const user = currentUser();
  if (!user) return <Navigate to={loginPath(pathname)} replace />;
  const current = user.accessRole || 'candidate';
  if (!['candidate', 'recruiter', 'admin'].includes(current)) return <Navigate to="/login" replace />;
  if (role !== current) return <Navigate to={workspace(current)} replace />;
  return children;
};

function Explore({children}) {
  const user = currentUser();
  return user?.accessRole === 'candidate' && user.targetRole
    ? <DashboardLayout>{React.cloneElement(children,{embedded:true})}</DashboardLayout>
    : children;
}

const router = createBrowserRouter([{element:<Frame/>,errorElement:<Recovery failure/>,children:[
  {path:'*',element:<Recovery/>},
  { path: '/terms', element: <Policy /> },
  { path: '/privacy', element: <Policy privacy /> },
  { path: '/recruiters', element: <App /> },
  {path:'/jobs',element:<Explore><Jobs/></Explore>},
  { path: '/admin', element: <ProtectedRoute role="admin"><Hiring mode="admin" /></ProtectedRoute> },
  { path: '/recruiter', element: <ProtectedRoute role="recruiter"><Hiring mode="workspace" /></ProtectedRoute> },
  { path: '/access', element: <ProtectedRoute><Explore><Hiring mode="candidate" /></Explore></ProtectedRoute> },
  {
    path: '/',
    element: <App />, // The Landing page
  },
  {
    path: '/research', element: <Explore><Company /></Explore>
  },
  {
    path: '/career/:username',
    element: <PublicProfile />
  },
  {
    path: '/login',
    element: <Login />
  },
  {
    path: '/register',
    element: <Register />
  },
  {
    path: '/onboarding',
    element: <ProtectedRoute><Onboarding /></ProtectedRoute>
  },
  {
    path: '/dashboard',
    element: <ProtectedRoute><DashboardLayout /></ProtectedRoute>,
    children: [
      { path: 'tracker', element: <Tracker /> },
      { path: 'assessments', element: <Assessments /> },
      { path: 'readiness', element: <Readiness /> },
      {
        index: true,
        element: <Dashboard />,
      },
      {
        path: 'gaps',
        element: <JobMatch />
      },
      {
        path: 'recommendations',
        element: <Recommendations />
      },
      {
        path: 'settings',
        element: <Privacy />
      }
    ]
  }
]}]);

export default function Router() {
  React.useEffect(() => {
    const verify = () => {
      if (localStorage.getItem('token')) api.get('/hiring/session').catch(() => {});
    };
    const changed = event => {
      if (event.key === 'user' && event.oldValue !== event.newValue) window.location.reload();
    };
    const timer = setInterval(verify, 20000);
    window.addEventListener('focus', verify);
    window.addEventListener('storage', changed);
    verify();
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', verify);
      window.removeEventListener('storage', changed);
    };
  }, []);
  return (
    <React.Suspense fallback={<Loading/>}>
      <RouterProvider router={router} />
    </React.Suspense>
  );
}
