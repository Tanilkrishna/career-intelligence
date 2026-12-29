import React from 'react';
import { createBrowserRouter, RouterProvider, Navigate } from 'react-router-dom';
import App from './App';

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
const ProtectedRoute = ({ children }) => {
  const token = localStorage.getItem('token');
  if (!token) return <Navigate to="/login" replace />;
  return children;
};

const router = createBrowserRouter([
  {
    path: '/',
    element: <App />, // The Landing page
  },
  {
    path: '/research', element: <Company />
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
]);

export default function Router() {
  return (
    <React.Suspense fallback={<div role="status" className="min-h-screen bg-gray-950 text-gray-200 p-8">Loading…</div>}>
      <RouterProvider router={router} />
    </React.Suspense>
  );
}
