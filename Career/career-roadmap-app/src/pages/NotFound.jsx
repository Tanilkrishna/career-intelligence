import { Link } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';

export default function NotFound() {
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
        <h1 style={{ fontSize: '2rem', marginBottom: '8px', color: '#0F172A' }}>404</h1>
        <p style={{ color: '#6B7280', marginBottom: '24px' }}>Page not found.</p>
        <Link to="/dashboard" className="btn btn-primary">Go to Dashboard</Link>
      </div>
    </div>
  );
}
