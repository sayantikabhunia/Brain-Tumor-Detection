import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../hooks'
import { Button, ErrorMessage } from '../components/ui'
import styles from './LoginPage.module.css'

export default function LoginPage() {
  const [mode, setMode]           = useState('login')    // 'login' | 'register'
  const [username, setUsername]   = useState('')
  const [password, setPassword]   = useState('')
  const [password2, setPassword2] = useState('')
  const [localError, setLocalError] = useState('')
  const { login, register, loading, error } = useAuth()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLocalError('')
    if (mode === 'register') {
      if (password !== password2) { setLocalError('Passwords do not match.'); return }
      await register({ username, password })
    } else {
      await login({ username, password })
    }
  }

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <div className={styles.logo}>
          <span className={styles.logoMark}>BT</span>
          <span className={styles.logoText}>NeuroScan<em>AI</em></span>
        </div>

        <div className={styles.tabs}>
          <button className={`${styles.tab} ${mode === 'login'    ? styles.tabActive : ''}`} onClick={() => setMode('login')}>Sign in</button>
          <button className={`${styles.tab} ${mode === 'register' ? styles.tabActive : ''}`} onClick={() => setMode('register')}>Register</button>
        </div>

        <form className={styles.form} onSubmit={handleSubmit}>
          <div className={styles.field}>
            <label className={styles.label}>Username</label>
            <input
              className={styles.input}
              type="text"
              value={username}
              onChange={e => setUsername(e.target.value)}
              placeholder="your_username"
              required
              autoFocus
            />
          </div>

          <div className={styles.field}>
            <label className={styles.label}>Password</label>
            <input
              className={styles.input}
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </div>

          {mode === 'register' && (
            <div className={styles.field}>
              <label className={styles.label}>Confirm password</label>
              <input
                className={styles.input}
                type="password"
                value={password2}
                onChange={e => setPassword2(e.target.value)}
                placeholder="••••••••"
                required
              />
            </div>
          )}

          <ErrorMessage message={localError || error} />

          <Button type="submit" size="lg" loading={loading} className={styles.submitBtn}>
            {mode === 'login' ? 'Sign in' : 'Create account'}
          </Button>
        </form>

        <p className={styles.footer}>
          {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
          <button className={styles.switchLink} onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>
            {mode === 'login' ? 'Register' : 'Sign in'}
          </button>
        </p>

        <p className={styles.homeLink}>
          <Link to="/">← Back to home</Link>
        </p>
      </div>
    </div>
  )
}