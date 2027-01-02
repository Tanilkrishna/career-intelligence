const { PostHog } = require('posthog-node');

const token = process.env.POSTHOG_PROJECT_TOKEN;
const host = process.env.POSTHOG_HOST;

let posthog = null;

if (token && host) {
  posthog = new PostHog(token, {
    host,
    enableExceptionAutocapture: true,
    // PostHog Logs: only explicit posthog.logger calls are exported, not console or morgan output
    logs: { serviceName: 'career-intelligence-backend' }
  });


} else if (process.env.NODE_ENV !== 'production') {
  const missing = token ? 'POSTHOG_HOST' : 'POSTHOG_PROJECT_TOKEN';
  console.warn(`${missing} variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once ${missing} is configured`);
}

// null when PostHog is not configured: call as posthog?.capture(...)
module.exports = posthog;
