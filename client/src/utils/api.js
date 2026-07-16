// client/src/utils/api.js  ← REPLACE

import axios from 'axios'

const api = axios.create({ baseURL: '/api' })

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('internhub_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      // ✅ Read role BEFORE clearing storage
      let role = null
      try {
        const u = localStorage.getItem('internhub_user')
        role = u ? JSON.parse(u)?.role : null
      } catch (_) {}

      localStorage.removeItem('internhub_token')
      localStorage.removeItem('internhub_user')

      // ✅ Admin → /admin/login  |  Intern → /signin
      window.location.href = (role === 'admin') ? '/admin/login' : '/signin'
    }
    return Promise.reject(err)
  }
)

export default api
