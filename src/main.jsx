import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './styles/huruf.css'
import './styles/tokens.css'
import './styles/base.css'
import './styles/blister.css'
import './styles/phone.css'
import './styles/landing.css'
import './styles/staff.css'
import './styles/patient-demo.css'
import './styles/mobile.css'
import './styles/forms.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
