import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import api from '../utils/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser]       = useState(null)
  const [token, setToken]     = useState(null)
  const [loading, setLoading] = useState(true)

  // ✅ FIX: Reload full user profile from server so role is always fresh
  const refreshUser = useCallback(async () => {
    try {
      const { data } = await api.get('/auth/me')
      const updated = { ...data }
      localStorage.setItem('internhub_user', JSON.stringify(updated))
      setUser(updated)
      return updated
    } catch (_) {
      return null
    }
  }, [])

  useEffect(() => {
    const savedToken = localStorage.getItem('internhub_token')
    const savedUser  = localStorage.getItem('internhub_user')
    if (savedToken && savedUser) {
      setToken(savedToken)
      try {
        setUser(JSON.parse(savedUser))
      } catch (_) {}
    }
    setLoading(false)
  }, [])

  const login = (tokenVal, userData) => {
    localStorage.setItem('internhub_token', tokenVal)
    localStorage.setItem('internhub_user', JSON.stringify(userData))
    setToken(tokenVal)
    setUser(userData)
  }

  const logout = () => {
    localStorage.removeItem('internhub_token')
    localStorage.removeItem('internhub_user')
    setToken(null)
    setUser(null)
  }

  // ✅ FIX Bug 2: Central upload helper — uploads file then auto-refreshes user
  //    so graph/status/completion updates everywhere immediately after upload
  const uploadFile = useCallback(async (internId, file, onProgress) => {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('internId', internId)

    const { data } = await api.post('/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (e) => {
        if (onProgress) onProgress(Math.round((e.loaded * 100) / e.total))
      },
    })

    // Force refresh user data so graph, status, completion all update
    await refreshUser()
    return data
  }, [refreshUser])

  // ✅ FIX Bug 3: Central feedback helper — ensures role header is sent correctly
  const submitFeedback = useCallback(async (internId, feedback) => {
    // role is already in the JWT but we also explicitly include it in body
    const { data } = await api.post('/feedback', {
      internId,
      feedback,
      role: user?.role,   // backend double-check
    })
    return data
  }, [user])

  return (
    <AuthContext.Provider value={{
      user, token, login, logout, loading,
      refreshUser, uploadFile, submitFeedback,
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
export { AuthContext }