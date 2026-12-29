import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '',
  headers: { 'Content-Type': 'application/json' },
})

// Response interceptor — auto-logout on 401
api.interceptors.response.use(
    res => res,
    err => {
        const isLoginRequest = err.config?.url?.includes('/auth/login')

        if (err.response?.status === 401 && !isLoginRequest) {
            localStorage.removeItem('qw_token')
            delete api.defaults.headers.common['Authorization']
            window.location.href = '/login'
        }

        return Promise.reject(err)
    }
)

export default api
