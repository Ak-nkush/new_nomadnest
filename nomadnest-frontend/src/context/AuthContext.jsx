import { createContext, useContext, useState, useEffect } from 'react'
import { userAPI } from '../services/api'
import { normalizeAuthUser } from '../utils/authUser'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(localStorage.getItem('nn_token') || null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchUser = async () => {
      if (token) {
        try {
          const res = await userAPI.getMe()
          setUser(normalizeAuthUser(res?.data))
        } catch {
          localStorage.removeItem('nn_token')
          setToken(null)
        }
      }
      setLoading(false)
    }
    fetchUser()
  }, [token])

  const login = (userData, authToken) => {
    setUser(normalizeAuthUser(userData?.data || userData))
    setToken(authToken)
    localStorage.setItem('nn_token', authToken)
  }

  const logout = () => {
    setUser(null)
    setToken(null)
    localStorage.removeItem('nn_token')
  }

  return (
    <AuthContext.Provider value={{
      user,
      token,
      login,
      logout,
      setUser,
      isLoggedIn: !!token,
      isProfileComplete: user?.isProfileComplete,
      loading
    }}>
      {!loading && children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
