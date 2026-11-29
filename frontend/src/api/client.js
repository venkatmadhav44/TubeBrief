import axios from 'axios'

const client = axios.create({
  baseURL: '/api',
  timeout: 30000, // yt-dlp fetches can take a few seconds
  headers: { 'Content-Type': 'application/json' },
})

// Auto-attach JWT from localStorage on every request
client.interceptors.request.use((config) => {
  const token = localStorage.getItem('tubebrief_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Centralised error shape
client.interceptors.response.use(
  (res) => res,
  (err) => {
    const detail = err.response?.data?.detail
    let message
    if (Array.isArray(detail) && detail.length > 0) {
      message = detail[0]?.msg || JSON.stringify(detail[0])
    } else if (typeof detail === 'string') {
      message = detail
    } else if (err.response?.status === 500 && !err.response?.data) {
      message = 'Cannot reach the backend server. Please ensure the FastAPI backend is running on port 8000.'
    } else {
      message =
        err.response?.data?.message ||
        err.message ||
        'An unexpected error occurred'
    }
    return Promise.reject(new Error(typeof message === 'string' ? message : JSON.stringify(message)))
  }
)

export default client
