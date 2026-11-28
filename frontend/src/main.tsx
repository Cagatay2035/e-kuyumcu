import { loadMarket } from './data/products'
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './app/App'
import { ComparisonProvider } from './context/ComparisonContext'
import { AuthProvider } from './context/AuthContext'
import './index.css'

loadMarket().then(() => ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AuthProvider>
      <ComparisonProvider>
        <App />
      </ComparisonProvider>
    </AuthProvider>
  </React.StrictMode>,
)).catch(() => {
  document.getElementById('root')!.textContent = 'API bağlantısı kurulamadı. Docker servislerini başlatıp sayfayı yenileyin.'
})