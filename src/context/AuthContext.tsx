import React, { createContext, useContext, useEffect, useState, useCallback } from 'react'
import type { User, LoginCredentials, RegisterCredentials } from '../types/auth'
import { authService } from '../services/authService'
import { AUTH_TOKEN_KEY } from '../services/apiClient'

interface AuthContextType {
  user: User | null
  token: string | null
  isLoading: boolean
  isAuthenticated: boolean
  login: (credentials: LoginCredentials) => Promise<User>
  register: (credentials: RegisterCredentials) => Promise<User>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(AUTH_TOKEN_KEY))
  const [isLoading, setIsLoading] = useState<boolean>(true)

  // Verify stored token on initial app load
  useEffect(() => {
    let isMounted = true

    async function initializeAuth() {
      const storedToken = localStorage.getItem(AUTH_TOKEN_KEY)
      if (!storedToken) {
        if (isMounted) {
          setIsLoading(false)
        }
        return
      }

      try {
        const currentUser = await authService.getMe()
        if (isMounted) {
          setUser(currentUser)
          setToken(storedToken)
        }
      } catch {
        console.warn('[Auth] Session token invalid or expired. Resetting session.')
        localStorage.removeItem(AUTH_TOKEN_KEY)
        if (isMounted) {
          setUser(null)
          setToken(null)
        }
      } finally {
        if (isMounted) {
          setIsLoading(false)
        }
      }
    }

    void initializeAuth()

    // Listen for unauthorized 401 broadcast events from apiClient interceptor
    const handleUnauthorized = () => {
      setUser(null)
      setToken(null)
    }

    window.addEventListener('medicare:unauthorized', handleUnauthorized)
    return () => {
      isMounted = false
      window.removeEventListener('medicare:unauthorized', handleUnauthorized)
    }
  }, [])

  const login = useCallback(async (credentials: LoginCredentials): Promise<User> => {
    setIsLoading(true)
    try {
      const response = await authService.login(credentials)
      setUser(response.user)
      setToken(response.token)
      return response.user
    } finally {
      setIsLoading(false)
    }
  }, [])

  const register = useCallback(async (credentials: RegisterCredentials): Promise<User> => {
    setIsLoading(true)
    try {
      const response = await authService.register(credentials)
      setUser(response.user)
      setToken(response.token)
      return response.user
    } finally {
      setIsLoading(false)
    }
  }, [])

  const logout = useCallback(async (): Promise<void> => {
    setIsLoading(true)
    try {
      await authService.logout()
    } finally {
      setUser(null)
      setToken(null)
      setIsLoading(false)
    }
  }, [])

  const value: AuthContextType = {
    user,
    token,
    isLoading,
    isAuthenticated: !!user,
    login,
    register,
    logout,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
