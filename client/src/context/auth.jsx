import { useMemo, useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'

import { SESSION_KEY } from '../config/constants'
import { AuthContext } from './auth-context'
import { useAuth } from '../hooks/use-auth'

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => {
    const stored = localStorage.getItem(SESSION_KEY)
    return stored ? JSON.parse(stored) : null
  })

  const saveSession = (nextSession) => {
    setSession(nextSession)
    localStorage.setItem(SESSION_KEY, JSON.stringify(nextSession))
  }

  const clearSession = () => {
    setSession(null)
    localStorage.removeItem(SESSION_KEY)
  }

  const value = useMemo(() => ({ session, saveSession, clearSession }), [session])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function ProtectedRoute({ children }) {
  const { session } = useAuth()
  const location = useLocation()
  if (!session?.token) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }
  return children
}
