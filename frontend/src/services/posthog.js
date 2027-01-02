import posthog from 'posthog-js';

const token = import.meta.env.VITE_POSTHOG_PROJECT_TOKEN;
const host = import.meta.env.VITE_POSTHOG_HOST;
const enabled = Boolean(token && host);

export function capture(event, properties) {
  if (enabled) posthog.capture(event, properties);
}

export function captureException(error) {
  if (enabled) posthog.captureException(error);
}

// Link this browser to the signed-in user, keyed on the database id
export function identifyUser(user) {
  if (!token || !host || !user?.id) return;

  const distinctId = String(user.id);
  // Switching accounts without a logout must not merge the two users
  if (posthog.get_property('$user_state') === 'identified' && posthog.get_distinct_id() !== distinctId) {
    posthog.reset();
  }
  posthog.identify(distinctId, {
    email: user.email,
    ...(user.targetRole && { target_role: user.targetRole }),
  });
}

// Only reset an identified session, so anonymous history is kept
export function resetUser() {
  if (token && host && posthog.get_property('$user_state') === 'identified') {
    posthog.reset();
  }
}

if (enabled) {
  const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

  posthog.init(token, {
    api_host: host,
    defaults: '2026-08-30',
    // Report uncaught errors and unhandled promise rejections to error tracking
    capture_exceptions: true,
    // Send the distinct and session ids to the backend so both sides share one person
    tracing_headers: [new URL(apiUrl, window.location.origin).hostname],
  });

  // Identify a user who is already logged in when the app loads
  try {
    if (localStorage.getItem('token')) {
      identifyUser(JSON.parse(localStorage.getItem('user')));
    }
  } catch {
    // A malformed or unavailable stored user must not stop the app from booting
  }
}
