import { lazy, Suspense } from 'react';
import { createBrowserRouter } from 'react-router-dom';
import ProtectedLayout from '../layouts/ProtectedLayout';
import PublicLayout from '../layouts/PublicLayout';
import RouteErrorBoundary from '../components/ErrorBoundary';
import LoadingScreen from '../components/LoadingScreen';

const LandingPage = lazy(() => import('../pages/LandingPage'));
const Login = lazy(() => import('../pages/Login'));
const Register = lazy(() => import('../pages/Register'));
const Dashboard = lazy(() => import('../pages/Dashboard'));
const SkillAssessment = lazy(() => import('../pages/SkillAssessment'));
const TestPage = lazy(() => import('../pages/TestPage'));
const ResultPage = lazy(() => import('../pages/ResultPage'));
const Profile = lazy(() => import('../pages/Profile'));
const NotFound = lazy(() => import('../pages/NotFound'));

function SuspenseWrapper({ children }) {
  return <Suspense fallback={<LoadingScreen />}>{children}</Suspense>;
}

export const router = createBrowserRouter([
  {
    errorElement: <RouteErrorBoundary />,
    children: [
      {
        element: <PublicLayout />,
        children: [
          {
            index: true,
            element: <SuspenseWrapper><LandingPage /></SuspenseWrapper>,
          },
          {
            path: '/login',
            element: <SuspenseWrapper><Login /></SuspenseWrapper>,
          },
          {
            path: '/register',
            element: <SuspenseWrapper><Register /></SuspenseWrapper>,
          },
        ],
      },
      {
        element: <ProtectedLayout />,
        children: [
          {
            path: '/dashboard',
            element: <SuspenseWrapper><Dashboard /></SuspenseWrapper>,
          },
          {
            path: '/skills',
            element: <SuspenseWrapper><SkillAssessment /></SuspenseWrapper>,
          },
          {
            path: '/test/:skillId',
            element: <SuspenseWrapper><TestPage /></SuspenseWrapper>,
          },
          {
            path: '/results',
            element: <SuspenseWrapper><ResultPage /></SuspenseWrapper>,
          },
          {
            path: '/profile',
            element: <SuspenseWrapper><Profile /></SuspenseWrapper>,
          },
        ],
      },
      {
        path: '*',
        element: <SuspenseWrapper><NotFound /></SuspenseWrapper>,
      },
    ],
  },
]);
