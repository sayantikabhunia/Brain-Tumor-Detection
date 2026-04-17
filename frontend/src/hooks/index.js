import { useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { inferenceApi, authApi, scansApi } from '../services/api'
import { useAuthStore } from '../store/authStore'

// ── useAuth ──────────────────────────────────────────────────────────────────
export function useAuth() {
  const { setAuth, clearAuth } = useAuthStore()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [error, setError]   = useState(null)

  const login = useCallback(async (credentials) => {
    setLoading(true); setError(null)
    try {
      const { data } = await authApi.login(credentials)
      setAuth(data.token, data.user)
      navigate('/')
    } catch (e) {
      setError(e.response?.data?.detail || 'Login failed')
    } finally { setLoading(false) }
  }, [setAuth, navigate])

  const register = useCallback(async (credentials) => {
    setLoading(true); setError(null)
    try {
      const { data } = await authApi.register(credentials)
      setAuth(data.token, data.user)
      navigate('/')
    } catch (e) {
      setError(e.response?.data || 'Registration failed')
    } finally { setLoading(false) }
  }, [setAuth, navigate])

  const logout = useCallback(async () => {
    try { await authApi.logout() } catch (_) {}
    clearAuth()
    navigate('/login')
  }, [clearAuth, navigate])

  return { login, register, logout, loading, error }
}

// ── useInference ─────────────────────────────────────────────────────────────
export function useInference() {
  const navigate = useNavigate()
  const [stage, setStage]       = useState('idle')   // idle|uploading|processing|done|error
  const [progress, setProgress] = useState(0)
  const [error, setError]       = useState(null)

  const run = useCallback(async (file) => {
    setStage('uploading'); setError(null); setProgress(0)
    try {
      const { data } = await inferenceApi.runPipeline(file, pct => {
        setProgress(pct)
        if (pct === 100) setStage('processing')
      })
      // If async job, poll; if sync, navigate immediately
      if (data.job_id) {
        await pollJob(data.job_id, setStage)
        navigate(`/results/${data.scan_id}`)
      } else {
        setStage('done')
        navigate(`/results/${data.scan_id}`)
      }
    } catch (e) {
      setStage('error')
      setError(e.response?.data?.detail || 'Inference failed')
    }
  }, [navigate])

  return { run, stage, progress, error }
}

async function pollJob(jobId, setStage) {
  const INTERVAL = 2000
  const TIMEOUT  = 120000
  const start    = Date.now()
  while (Date.now() - start < TIMEOUT) {
    const { data } = await inferenceApi.getStatus(jobId)
    if (data.status === 'done')   return
    if (data.status === 'error')  throw new Error(data.detail)
    setStage(`processing — ${data.step || '…'}`)
    await new Promise(r => setTimeout(r, INTERVAL))
  }
  throw new Error('Inference timed out')
}

// ── useScans ─────────────────────────────────────────────────────────────────
export function useScans() {
  const [scans,   setScans]   = useState([])
  const [loading, setLoading] = useState(false)
  const [error,   setError]   = useState(null)

  const fetchScans = useCallback(async (params) => {
    setLoading(true); setError(null)
    try {
      const { data } = await scansApi.list(params)
      setScans(data.results ?? data)
    } catch (e) {
      setError(e.response?.data?.detail || 'Failed to load history')
    } finally { setLoading(false) }
  }, [])

  const deleteScan = useCallback(async (id) => {
    await scansApi.delete(id)
    setScans(prev => prev.filter(s => s.id !== id))
  }, [])

  return { scans, loading, error, fetchScans, deleteScan }
}