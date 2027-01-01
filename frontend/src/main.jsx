import React from 'react'
import ReactDOM from 'react-dom/client'
import posthog from 'posthog-js'
import './services/posthog.js'
import Router from './router.jsx'
import './index.css'

ReactDOM.createRoot(document.getElementById('root'), {
  // Render errors caught by an error boundary (including React Router's) never reach window.onerror
  onCaughtError: (error, errorInfo) => {
    console.error(error, errorInfo.componentStack)
    posthog.captureException(error)
  },
}).render(
  <React.StrictMode>
    <Router />
  </React.StrictMode>,
)
