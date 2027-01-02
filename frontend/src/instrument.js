import * as Sentry from '@sentry/react'

const apiUrl = new URL(import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1', window.location.origin)
Sentry.init({
  dsn: import.meta.env.VITE_SENTRY_DSN,
  environment: import.meta.env.MODE,
  release: import.meta.env.VITE_SENTRY_RELEASE,
  integrations: [Sentry.browserTracingIntegration()],
  tracePropagationTargets: [/^\//, apiUrl.href],
  tracesSampleRate: import.meta.env.DEV ? 1 : 0.1,
  sendDefaultPii: false,
})
