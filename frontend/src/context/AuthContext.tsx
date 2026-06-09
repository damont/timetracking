import { createContext, useContext, useState, useEffect, type ReactNode } from 'react'
import { api } from '../api/client'
import type { User } from '../types'

interface AuthContextType {
  isAuthenticated: boolean
  isLoading: boolean
  user: User | null
  login: (email: string, password: string) => Promise<void>
  googleLogin: (credential: string) => Promise<void>
  setTokenAndFetch: (accessToken: string) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthContextType | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (api.isAuthenticated()) {
      api.get<User>('/api/auth/me')
        .then(setUser)
        .catch(() => api.clearToken())
        .finally(() => setIsLoading(false))
    } else {
      setIsLoading(false)
    }
  }, [])

  const setTokenAndFetch = async (accessToken: string) => {
    api.setToken(accessToken)
    const userData = await api.get<User>('/api/auth/me')
    setUser(userData)
  }

  const login = async (email: string, password: string) => {
    const res = await api.post<{ access_token: string }>('/api/auth/login', { email, password })
    await setTokenAndFetch(res.access_token)
  }

  const googleLogin = async (credential: string) => {
    const res = await api.googleLogin(credential)
    await setTokenAndFetch(res.access_token)
  }

  const logout = () => {
    api.clearToken()
    setUser(null)
  }

  return (
    <AuthContext.Provider
      value={{ isAuthenticated: !!user, isLoading, user, login, googleLogin, setTokenAndFetch, logout }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)!
