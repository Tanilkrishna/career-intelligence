import { AuthProvider } from './context/AuthContext';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import ProtectedLayout from './layouts/ProtectedLayout';
import PublicLayout from './layouts/PublicLayout';
import './App.css';

const LandingPage = lazy(() => import('./pages/LandingPage'));
const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const RoadmapPage = lazy(() => import('./pages/RoadmapPage'));
const ReadinessPage = lazy(() => import('./pages/ReadinessPage'));
const ProgressPage = lazy(() => import('./pages/ProgressPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const NotFound = lazy(() => import('./pages/NotFound'));

function Loading() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}>
      <div className="spinner" />
    </div>
  );
}

const router = createBrowserRouter([
  {
    element: <PublicLayout />,
    children: [
      {
        path: '/',
        element: <Suspense fallback={<Loading />}><LandingPage /></Suspense>,
      },
      {
        path: '/login',
        element: <Suspense fallback={<Loading />}><Login /></Suspense>,
      },
      {
        path: '/register',
        element: <Suspense fallback={<Loading />}><Register /></Suspense>,
      },
    ],
  },
  {
    element: <ProtectedLayout />,
    children: [
      { path: '/dashboard', element: <Suspense fallback={<Loading />}><DashboardPage /></Suspense> },
      { path: '/roadmap', element: <Suspense fallback={<Loading />}><RoadmapPage /></Suspense> },
      { path: '/readiness', element: <Suspense fallback={<Loading />}><ReadinessPage /></Suspense> },
      { path: '/progress', element: <Suspense fallback={<Loading />}><ProgressPage /></Suspense> },
      { path: '/profile', element: <Suspense fallback={<Loading />}><ProfilePage /></Suspense> },
    ],
  },
  {
    path: '*',
    element: <Suspense fallback={<Loading />}><NotFound /></Suspense>,
  },
]);

export default function App() {
  return (
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  );
}
