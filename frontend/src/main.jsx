import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './App.css'

const savedTheme = localStorage.getItem('darkTheme')
if (savedTheme === 'true') {
  document.body.classList.add('dark-theme')
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)