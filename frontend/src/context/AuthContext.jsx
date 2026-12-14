import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import {
  getCurrentSession,
  isCognitoConfigured,
  sessionToUser,
  signIn,
  signOut,
} from '../services/cognito'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getCurrentSession()
      .then((session) => setUser(session && session.isValid() ? sessionToUser(session) : null))
      .catch(() => setUser(null))
      .finally(() => setLoading(false))
  }, [])

  const login = async (email, password) => {
    const session = await signIn(email, password)
    setUser(sessionToUser(session))
  }

  const logout = () => {
    signOut()
    setUser(null)
  }

  const value = useMemo(
    () => ({
      user,
      loading,
      login,
      logout,
      isConfigured: isCognitoConfigured,
      token: user?.accessToken,
    }),
    [user, loading],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider')
  return context
}
