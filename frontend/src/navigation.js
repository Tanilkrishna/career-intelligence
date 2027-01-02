// Accept only known app paths. Never forward arbitrary URLs or OAuth parameters.
const candidatePaths = new Set([
  '/dashboard', '/dashboard/tracker', '/dashboard/assessments', '/dashboard/readiness', '/dashboard/gaps',
  '/dashboard/recommendations', '/dashboard/settings', '/onboarding', '/access',
]);

export function destination(path) {
  const normalized = path?.toLowerCase().replace(/\/+$/, '');
  return candidatePaths.has(normalized) || ['/admin', '/recruiter'].includes(normalized) ? normalized : '';
}

export function workspace(role) {
  return role === 'admin' ? '/admin' : role === 'recruiter' ? '/recruiter' : '/dashboard';
}

export function afterLogin(role, path, hiring, draft) {
  if (workspace(role) !== '/dashboard') return workspace(role);
  if (hiring || path === '/recruiter') return '/access';
  if (candidatePaths.has(path)) return path;
  return draft ? '/dashboard/gaps' : '/dashboard';
}

export function loginPath(path) {
  const next = destination(path);
  return next ? '/login?next=' + encodeURIComponent(next) : '/login';
}

export function currentUser() {
  if (!localStorage.getItem('token')) return null;
  try {
    const user = JSON.parse(localStorage.getItem('user'));
    return user && typeof user === 'object' && !Array.isArray(user) ? user : null;
  } catch {
    return null;
  }
}

// OAuth leaves the app. Keep only an allowlisted path in this tab for the flow lifetime.
export function rememberNext(path) {
  try {
    sessionStorage.setItem('oauthNext', JSON.stringify({ path: destination(path), expires: Date.now() + 600000 }));
  } catch { /* Storage can be unavailable in private browsing. */ }
}
export function socialNext() {
  try {
    const saved = JSON.parse(sessionStorage.getItem('oauthNext'));
    return saved?.expires > Date.now() ? destination(saved.path) : '';
  } catch {
    return '';
  }
}
