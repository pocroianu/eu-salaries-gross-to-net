import React from 'react'
import ReactDOM from 'react-dom/client'
import { ThemeProvider } from '@pocroianu/ui'
import '@pocroianu/ui/styles.css'
import './index.css'
import App from './App.jsx'
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ThemeProvider storageKey="eu-salaries-theme">
      <App />
    </ThemeProvider>
  </React.StrictMode>,
)
