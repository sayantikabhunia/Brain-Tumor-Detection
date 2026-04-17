import axios from 'axios'
import { useAuthStore } from '../store/authStore'

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api'

const api = axios.create({ baseURL: BASE_URL })

// Attach token to every request
api.interceptors.request.use(cfg => {
  const token = useAuthStore.getState().token
  if (token) cfg.headers.Authorization = `Token ${token}`
  return cfg
})

// Auto-logout on 401
api.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401) {
      useAuthStore.getState().clearAuth()
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

// ── Auth ──────────────────────────────────────────────────────────────────────
export const authApi = {
  login:    (data) => api.post('/auth/login/', data),
  register: (data) => api.post('/auth/register/', data),
  logout:   ()     => api.post('/auth/logout/'),
  me:       ()     => api.get('/auth/me/'),
}

// ── Inference ────────────────────────────────────────────────────────────────
export const inferenceApi = {
  // Upload MRI and run pipeline; returns scan record with result_id
  runPipeline: (file, onProgress) => {
    const form = new FormData()
    form.append('image', file)
    return api.post('/inference/run/', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: e => {
        if (onProgress) onProgress(Math.round((e.loaded / e.total) * 100))
      },
    })
  },
  // Poll status of an async job
  getStatus: (jobId) => api.get(`/inference/status/${jobId}/`),
}

// ── Scans / History ──────────────────────────────────────────────────────────
export const scansApi = {
  list:      (params) => api.get('/scans/', { params }),
  get:       (id)     => api.get(`/scans/${id}/`),
  delete:    (id)     => api.delete(`/scans/${id}/`),
}

export default api