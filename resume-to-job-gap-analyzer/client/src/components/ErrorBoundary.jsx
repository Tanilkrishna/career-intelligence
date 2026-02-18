import { useRouteError, isRouteErrorResponse, Link } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';

export default function RouteErrorBoundary() {
  const error = useRouteError();

  if (isRouteErrorResponse(error)) {
    return (
      <div style={{
        minHeight: '100dvh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#F7F9FC',
      }}>
        <div style={{ textAlign: 'center' }}>
          <AlertTriangle size={48} style={{ color: '#EF4444', marginBottom: '16px' }} />
          <h1 style={{ fontSize: '2rem', marginBottom: '8px', color: '#0F172A' }}>{error.status}</h1>
          <p style={{ color: '#6B7280', marginBottom: '24px' }}>{error.statusText}</p>
          <Link to="/" className="btn btn-primary">Go to Dashboard</Link>
        </div>
      </div>
    );
  }

  return (
    <div style={{
      minHeight: '100dvh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: '#F7F9FC',
    }}>
      <div style={{ textAlign: 'center' }}>
        <AlertTriangle size={48} style={{ color: '#EF4444', marginBottom: '16px' }} />
        <h1 style={{ fontSize: '2rem', marginBottom: '8px', color: '#0F172A' }}>Something went wrong</h1>
        <p style={{ color: '#6B7280', marginBottom: '24px' }}>
          {error?.message || 'An unexpected error occurred.'}
        </p>
        <Link to="/" className="btn btn-primary">Go to Dashboard</Link>
      </div>
    </div>
  );
}
