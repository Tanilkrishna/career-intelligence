import { Analytics } from '@vercel/analytics/react'
import posthog from 'posthog-js'
import './services/posthog.js'
import './instrument.js'
import * as Sentry from '@sentry/react'
import "@fontsource-variable/inter";
import React from 'react'
import ReactDOM from 'react-dom/client'
import Router from './router.jsx'
import ToastProvider from './components/ToastProvider.jsx'
import './index.css'
import './refinement.css'

ReactDOM.createRoot(document.getElementById('root'), {
  onUncaughtError: Sentry.reactErrorHandler(),
  onCaughtError: Sentry.reactErrorHandler((error) => posthog.captureException(error)),
  onRecoverableError: Sentry.reactErrorHandler(),
}).render(
  <React.StrictMode>
    <ToastProvider>
      <Router />
      {(import.meta.env.VITE_VERCEL_ANALYTICS === 'true' || window.location.hostname.endsWith('.vercel.app')) && <Analytics />}
    </ToastProvider>
  </React.StrictMode>,
)
import './summit.css'
import './studio.css'
import './atlas.css'
