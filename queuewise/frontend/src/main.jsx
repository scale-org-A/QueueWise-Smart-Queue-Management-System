import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import App from './App.jsx'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: '#1e1e30',
            color: '#e8e8ed',
            border: '1px solid #2e2e45',
            fontFamily: 'DM Sans, sans-serif',
            fontSize: '14px',
          },
          success: { iconTheme: { primary: '#00b4a6', secondary: '#0f0e17' } },
          error:   { iconTheme: { primary: '#ff6b35', secondary: '#0f0e17' } },
        }}
      />
    </BrowserRouter>
  </React.StrictMode>
)
