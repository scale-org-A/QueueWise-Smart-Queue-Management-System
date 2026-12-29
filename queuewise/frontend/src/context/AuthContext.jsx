import { createContext, useContext, useState, useEffect } from 'react'
import api from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('qw_token')
    if (token) {
      api.defaults.headers.common['Authorization'] = `Bearer ${token}`
      api.get('/auth/me')
          .then(res => setUser(res.data.data || res.data))
          .catch(() => {
            localStorage.removeItem('qw_token')
            delete api.defaults.headers.common['Authorization']
          })
          .finally(() => setLoading(false))
    } else {
      setLoading(false)
    }
  }, [])

  const login = async (email, password) => {
    const response = await api.post('/auth/login', { email, password })
    console.log('LOGIN RESPONSE:', response.data)

    const payload = response.data.data || response.data

    localStorage.setItem('qw_token', payload.token)
    api.defaults.headers.common['Authorization'] = `Bearer ${payload.token}`
    setUser(payload.user)

    return payload.user
  }

  const register = async (name, email, password) => {
    const response = await api.post('/auth/register', { name, email, password })
    const payload = response.data.data || response.data

    localStorage.setItem('qw_token', payload.token)
    api.defaults.headers.common['Authorization'] = `Bearer ${payload.token}`
    setUser(payload.user)

    return payload.user
  }

  const logout = () => {
    localStorage.removeItem('qw_token')
    delete api.defaults.headers.common['Authorization']
    setUser(null)
  }

  return (
      <AuthContext.Provider
          value={{ user, loading, login, register, logout, isAdmin: user?.role === 'ADMIN' }}
      >
        {children}
      </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)