import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './components/AuthContext'
import LoginForm from './components/LoginForm'
import RegisterForm from './components/RegisterForm'
import WelcomePage from './components/WelcomePage'
import Catalog from './components/Catalog'
import Profile from './components/Profile'
import AdminPanel from './components/AdminPanel'
import CarDetailsPage from './components/CarDetailsPage' 
import './App.css'

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { currentUser, loading } = useAuth()

  if (loading) return <div className="loading">Загрузка...</div>
  
  if (!currentUser) {
    return <Navigate to="/login" replace />
  }
  
  if (allowedRoles && !allowedRoles.includes(currentUser.role)) {
    return <Navigate to="/catalog" replace />
  }

  return children
}

const Navigation = () => {
  const navigate = useNavigate() 
  const { currentUser, logout } = useAuth()

  return (
    <header>
      {/* Логотип теперь кликабельный и ведет на главную (/) */}
      <h1 onClick={() => navigate('/')} style={{ cursor: 'pointer' }} title="На главную">
        AutoSale
      </h1>
      <nav>
        {/* Ссылка на каталог видна всем */}
        <a href="/catalog" title="Каталог">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="3" width="7" height="7"></rect>
            <rect x="14" y="3" width="7" height="7"></rect>
            <rect x="14" y="14" width="7" height="7"></rect>
            <rect x="3" y="14" width="7" height="7"></rect>
          </svg>
        </a>

        {currentUser ? (
          <>
            <a href="/profile" title="Профиль">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                <circle cx="12" cy="7" r="4"></circle>
              </svg>
            </a>
            
            {(currentUser.role === 'director' || currentUser.role === 'developer') && (
              <a href="/admin" title="Админка">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
                </svg>
              </a>
            )}

            <a href="#" onClick={(e) => { e.preventDefault(); logout(); }} title="Выйти">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
                <polyline points="16 17 21 12 16 7"></polyline>
                <line x1="21" y1="12" x2="9" y2="12"></line>
              </svg>
            </a>
          </>
        ) : (
          <a href="/login" title="Войти" className="login-btn">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
              <circle cx="12" cy="7" r="4"></circle>
            </svg>
          </a>
        )}
      </nav>
    </header>
  )
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="app">
          <Navigation />
          <main id="mainContent">
            <Routes>
              {/* Главная страница - Приветственная (WelcomePage) */}
              <Route path="/" element={<WelcomePage />} />
              
              <Route path="/login" element={<LoginForm />} />
              <Route path="/register" element={<RegisterForm />} />
              <Route path="/catalog" element={<Catalog />} />
              
              {/* ✅ НОВАЯ СТРАНИЦА: Детали автомобиля */}
              <Route path="/car/:id" element={<CarDetailsPage />} />
              
              {/* Защищенные маршруты */}
              <Route path="/profile" element={
                <ProtectedRoute>
                  <Profile />
                </ProtectedRoute>
              } />
              
              <Route path="/admin" element={
                <ProtectedRoute allowedRoles={['director', 'developer']}>
                  <AdminPanel />
                </ProtectedRoute>
              } />
              
              {/* Перенаправление с неизвестных путей на главную */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
        </div>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App