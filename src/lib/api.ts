import axios from 'axios'
import { useAuthStore } from '../store/useAuthStore'

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000/api',
})

const refreshClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000/api',
})

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config
    const status = error.response?.status
    const isAuthRequest =
      originalRequest?.url?.includes('/auth/login') ||
      originalRequest?.url?.includes('/auth/refresh')

    if (status !== 401 || originalRequest?._retry || isAuthRequest) {
      return Promise.reject(error)
    }

    const { refreshToken, setTokens, setAuth, logout, user } = useAuthStore.getState()
    if (!refreshToken) {
      logout()
      return Promise.reject(error)
    }

    originalRequest._retry = true

    try {
      const res = await refreshClient.post('/auth/refresh', { refreshToken })
      const nextAccessToken = res.data.accessToken
      const nextRefreshToken = res.data.refreshToken

      if (res.data.user && user) {
        setAuth(nextAccessToken, nextRefreshToken, res.data.user)
      } else {
        setTokens(nextAccessToken, nextRefreshToken)
      }

      originalRequest.headers.Authorization = `Bearer ${nextAccessToken}`
      return api(originalRequest)
    } catch (refreshError) {
      logout()
      return Promise.reject(refreshError)
    }
  }
)
