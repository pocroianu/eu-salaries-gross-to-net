import Preact from 'preact/compat'
import { render } from 'preact'
import { ThemeProvider } from '@pocroianu/blood-ui/preact'
import '@pocroianu/blood-ui/styles.css'
import './index.css'
import App from './App.jsx'
render(
  <Preact.StrictMode>
    <ThemeProvider storageKey="eu-salaries-theme">
      <App />
    </ThemeProvider>
  </Preact.StrictMode>,
  document.getElementById('root'),
)
