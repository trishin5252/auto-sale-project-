import { createContext, useContext, useState, useEffect } from 'react'
import axios from 'axios'

const AuthContext = createContext()

export const useAuth = () => useContext(AuthContext)

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    checkAuth()
  }, [])

  const checkAuth = async () => {
    try {
      const res = await axios.get('http://localhost:3000/api/auth/me', {
        withCredentials: true
      })
      setCurrentUser(res.data)
    } catch (err) {
      setCurrentUser(null)
    } finally {
      setLoading(false)
    }
  }

  const login = async (username, password) => {
    const res = await axios.post('http://localhost:3000/api/auth/login',
      { username, password },
      { withCredentials: true }
    )
    setCurrentUser(res.data)
    return res.data
  }

  const logout = async () => {
    await axios.post('http://localhost:3000/api/auth/logout', {}, {
      withCredentials: true
    })
    setCurrentUser(null)
  }

  return (
    <AuthContext.Provider value={{ currentUser, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  )
}