import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './index.css'

const saved = localStorage.getItem('trader-app')
if (saved) {
  try {
    const parsed = JSON.parse(saved)
    if (parsed?.state?.theme === 'dark') document.documentElement.classList.add('dark')
    if (parsed?.state?.theme === 'light') document.documentElement.classList.remove('dark')
  } catch {
    document.documentElement.classList.add('dark')
  }
} else {
  document.documentElement.classList.add('dark')
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
