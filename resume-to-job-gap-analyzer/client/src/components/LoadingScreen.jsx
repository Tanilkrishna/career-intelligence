export default function LoadingScreen() {
  return (
    <div className="app-shell" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100dvh' }}>
      <div style={{ textAlign: 'center' }}>
        <div className="spinner" />
        <p style={{ color: 'var(--muted)', marginTop: '16px' }}>Loading...</p>
      </div>
    </div>
  );
}
