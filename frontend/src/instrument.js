import * as Sentry from '@sentry/react'

const apiUrl = new URL(import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1', window.location.origin)
Sentry.init({
  dsn: import.meta.env.VITE_SENTRY_DSN ?? 'https://6912d250cc9d67ce2f5be1055366c9c7@o4512702498996224.ingest.de.sentry.io/4512702521081936',
  environment: import.meta.env.MODE,
  release: import.meta.env.VITE_SENTRY_RELEASE,
  integrations: [Sentry.browserTracingIntegration()],
  tracePropagationTargets: [/^\//, apiUrl.href],
  tracesSampleRate: import.meta.env.DEV ? 1 : 0.1,
  sendDefaultPii: false,
})
