import axios from 'axios'

export const AUTH_TOKEN_KEY = 'medicare_auth_token'

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? '/api',
  headers: {
    'Content-Type': 'application/json',
  },
})

// Attach Bearer token to all outgoing requests if stored in localStorage
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(AUTH_TOKEN_KEY)
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error),
)

// Intercept 401s (token expiration / invalidation) and dispatch session expiry event
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const url = error.config?.url || ''
      // Don't auto-logout if the 401 came from an explicit login attempt with wrong password
      if (!url.includes('/auth/login') && !url.includes('/auth/register')) {
        localStorage.removeItem(AUTH_TOKEN_KEY)
        window.dispatchEvent(new CustomEvent('medicare:unauthorized'))
      }
    }
    return Promise.reject(error)
  },
)
