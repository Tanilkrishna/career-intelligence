import "@fontsource-variable/inter";
import React from 'react'
import ReactDOM from 'react-dom/client'
import Router from './router.jsx'
import ToastProvider from './components/ToastProvider.jsx'
import './index.css'
import './refinement.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ToastProvider>
      <Router />
    </ToastProvider>
  </React.StrictMode>,
)
import './summit.css'
import './studio.css'
import './atlas.css'
