import {
  createContext,
  useContext,
  useState,
  useEffect,
  type ReactNode
} from 'react'
import { api } from '../api'

type Role = 'buyer' | 'seller' | 'admin'

type User = {
  id: number
  email: string
  role: Role
  first_name: string | null
  last_name: string | null
}

type AuthContextType = {
  user: User | null
  loading: boolean
  isAuthenticated: boolean
  login: (token: string) => Promise<User>
  logout: () => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function restoreSession() {
      const token = sessionStorage.getItem('ek-token')

      if (!token) {
        setLoading(false)
        return
      }

      try {
        const data = await api('/me')
        setUser(data)
      } catch {
        sessionStorage.removeItem('ek-token')
        setUser(null)
      } finally {
        setLoading(false)
      }
    }

    restoreSession()
  }, [])

  async function login(token: string): Promise<User> {
    sessionStorage.setItem('ek-token', token)

    try {
      const data = await api('/me')
      setUser(data)
      return data
    } catch (error) {
      sessionStorage.removeItem('ek-token')
      setUser(null)
      throw error
    }
  }

  function logout() {
    sessionStorage.removeItem('ek-token')
    setUser(null)
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: user !== null,
        login,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('AuthProvider bulunamadı')
  }

  return context
}