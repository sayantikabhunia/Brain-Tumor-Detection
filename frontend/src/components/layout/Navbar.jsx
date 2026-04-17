import { NavLink, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore'
import { useAuth } from '../../hooks'
import styles from './Navbar.module.css'

const NAV_LINKS = [
  { to: '/',        label: 'Home'    },
  { to: '/upload',  label: 'Analyze' },
  { to: '/history', label: 'History' },
  { to: '/about',   label: 'About'   },
]

export default function Navbar() {
  const user   = useAuthStore(s => s.user)
  const token  = useAuthStore(s => s.token)
  const { logout } = useAuth()

  return (
    <nav className={styles.nav}>
      <div className={styles.inner}>
        <NavLink to="/" className={styles.logo}>
          <span className={styles.logoMark}>BT</span>
          <span className={styles.logoText}>NeuroScan<em>AI</em></span>
        </NavLink>

        <ul className={styles.links}>
          {NAV_LINKS.map(({ to, label }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  `${styles.link} ${isActive ? styles.active : ''}`
                }
              >
                {label}
              </NavLink>
            </li>
          ))}
        </ul>

        <div className={styles.right}>
          {token ? (
            <>
              <span className={styles.username}>{user?.username}</span>
              <button className={styles.logoutBtn} onClick={logout}>Sign out</button>
            </>
          ) : (
            <NavLink to="/login" className={styles.loginBtn}>Sign in</NavLink>
          )}
        </div>
      </div>
    </nav>
  )
}