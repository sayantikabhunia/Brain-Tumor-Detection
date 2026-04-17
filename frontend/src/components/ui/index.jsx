// ── Button ───────────────────────────────────────────────────────────────────
import styles from './ui.module.css'

export function Button({ children, variant = 'primary', size = 'md', loading, disabled, className = '', ...props }) {
  return (
    <button
      className={`${styles.btn} ${styles[`btn_${variant}`]} ${styles[`btn_${size}`]} ${className}`}
      disabled={disabled || loading}
      {...props}
    >
      {loading && <span className={styles.btnSpinner} />}
      {children}
    </button>
  )
}

// ── Badge ────────────────────────────────────────────────────────────────────
const BADGE_COLOR = {
  glioma:      'purple',
  meningioma:  'orange',
  pituitary:   'accent',
  no_tumor:    'green',
  processing:  'gray',
  error:       'red',
}

export function Badge({ label, color }) {
  const c = color || BADGE_COLOR[label?.toLowerCase()] || 'gray'
  return <span className={`${styles.badge} ${styles[`badge_${c}`]}`}>{label}</span>
}

// ── Card ─────────────────────────────────────────────────────────────────────
export function Card({ children, className = '', ...props }) {
  return <div className={`${styles.card} ${className}`} {...props}>{children}</div>
}

// ── Spinner ──────────────────────────────────────────────────────────────────
export function Spinner({ size = 24 }) {
  return (
    <span
      className={styles.spinner}
      style={{ width: size, height: size }}
      role="status"
      aria-label="Loading"
    />
  )
}

// ── EmptyState ───────────────────────────────────────────────────────────────
export function EmptyState({ icon = '🔬', title, description }) {
  return (
    <div className={styles.empty}>
      <span className={styles.emptyIcon}>{icon}</span>
      <p className={styles.emptyTitle}>{title}</p>
      {description && <p className={styles.emptyDesc}>{description}</p>}
    </div>
  )
}

// ── ErrorMessage ─────────────────────────────────────────────────────────────
export function ErrorMessage({ message }) {
  if (!message) return null
  return <div className={styles.errorBox}>{message}</div>
}

// ── ProgressBar ──────────────────────────────────────────────────────────────
export function ProgressBar({ value, label }) {
  return (
    <div className={styles.progressWrap}>
      {label && <span className={styles.progressLabel}>{label}</span>}
      <div className={styles.progressTrack}>
        <div className={styles.progressFill} style={{ width: `${value}%` }} />
      </div>
      <span className={styles.progressPct}>{value}%</span>
    </div>
  )
}

// ── SectionHeader ─────────────────────────────────────────────────────────────
export function SectionHeader({ label, title, description }) {
  return (
    <div className={styles.sectionHeader}>
      {label && <span className={styles.sectionLabel}>{label}</span>}
      <h2 className={styles.sectionTitle}>{title}</h2>
      {description && <p className={styles.sectionDesc}>{description}</p>}
    </div>
  )
}