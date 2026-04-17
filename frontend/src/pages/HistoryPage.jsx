import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useScans } from '../hooks'
import { Badge, Spinner, EmptyState, ErrorMessage, Button, SectionHeader } from '../components/ui'
import styles from './HistoryPage.module.css'

const API_BASE = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:8000'

const FILTERS = ['All', 'Glioma', 'Meningioma', 'Pituitary', 'No Tumor']

export default function HistoryPage() {
  const { scans, loading, error, fetchScans, deleteScan } = useScans()
  const [filter,    setFilter]    = useState('All')
  const [deleting,  setDeleting]  = useState(null)
  const [search,    setSearch]    = useState('')

  useEffect(() => { fetchScans() }, [fetchScans])

  const filtered = scans.filter(s => {
    const matchFilter = filter === 'All' || s.predicted_class?.toLowerCase() === filter.toLowerCase().replace(' ', '_')
    const matchSearch = !search || s.original_filename?.toLowerCase().includes(search.toLowerCase()) || String(s.id).includes(search)
    return matchFilter && matchSearch
  })

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this scan?')) return
    setDeleting(id)
    try { await deleteScan(id) } finally { setDeleting(null) }
  }

  // Stats summary
  const total  = scans.length
  const tumor  = scans.filter(s => s.predicted_class?.toLowerCase() !== 'no_tumor').length
  const noTumor = total - tumor

  return (
    <div className={styles.page}>
      <SectionHeader label="Dashboard" title="Scan history" description="All MRI scans analyzed under your account." />

      {/* Summary stats */}
      {total > 0 && (
        <div className={styles.statsRow}>
          <StatCard val={total}   label="Total scans"   />
          <StatCard val={tumor}   label="Tumor detected" accent="orange" />
          <StatCard val={noTumor} label="No tumor"       accent="accent" />
        </div>
      )}

      {/* Filters + search */}
      <div className={styles.toolbar}>
        <div className={styles.filterPills}>
          {FILTERS.map(f => (
            <button
              key={f}
              className={`${styles.pill} ${filter === f ? styles.pillActive : ''}`}
              onClick={() => setFilter(f)}
            >
              {f}
            </button>
          ))}
        </div>
        <input
          type="text"
          placeholder="Search by filename or ID…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          className={styles.searchInput}
        />
      </div>

      <ErrorMessage message={error} />

      {loading ? (
        <div className={styles.center}><Spinner size={32} /></div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon="🔬"
          title={scans.length === 0 ? 'No scans yet' : 'No results match your filter'}
          description={scans.length === 0 ? 'Upload an MRI scan to get started.' : 'Try changing the filter or search term.'}
        />
      ) : (
        <div className={styles.grid}>
          {filtered.map(scan => (
            <ScanCard
              key={scan.id}
              scan={scan}
              onDelete={() => handleDelete(scan.id)}
              deleting={deleting === scan.id}
            />
          ))}
        </div>
      )}
    </div>
  )
}

function ScanCard({ scan, onDelete, deleting }) {
  const cls        = scan.predicted_class?.toLowerCase()
  const confidence = Math.round((scan.confidence || 0) * 100)

  return (
    <div className={styles.card}>
      <Link to={`/results/${scan.id}`} className={styles.cardThumb}>
        {scan.image_url
          ? <img src={`${API_BASE}${scan.image_url}`} alt="MRI" />
          : <span className={styles.thumbPlaceholder}>🧠</span>
        }
      </Link>
      <div className={styles.cardBody}>
        <div className={styles.cardTop}>
          <Badge label={scan.predicted_class} color={cls === 'no_tumor' ? 'green' : undefined} />
          <span className={styles.cardConf}>{confidence}%</span>
        </div>
        <p className={styles.cardFilename}>{scan.original_filename || `Scan #${scan.id}`}</p>
        <p className={styles.cardDate}>{new Date(scan.created_at).toLocaleDateString()}</p>
        <div className={styles.cardActions}>
          <Link to={`/results/${scan.id}`} className={styles.viewBtn}>View results →</Link>
          <Button variant="danger" size="sm" loading={deleting} onClick={onDelete}>Delete</Button>
        </div>
      </div>
    </div>
  )
}

function StatCard({ val, label, accent = 'purple' }) {
  return (
    <div className={styles.statCard}>
      <span className={`${styles.statVal} ${styles[`sv_${accent}`]}`}>{val}</span>
      <span className={styles.statLabel}>{label}</span>
    </div>
  )
}