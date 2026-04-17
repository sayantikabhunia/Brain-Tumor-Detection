import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { scansApi } from '../services/api'
import { Badge, Card, Spinner, ErrorMessage, Button } from '../components/ui'
import styles from './ResultsPage.module.css'

const API_BASE = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:8000'

const CLASS_INFO = {
  glioma:     { color: 'purple', desc: 'A tumor that starts in the glial cells of the brain or spinal cord.' },
  meningioma: { color: 'orange', desc: 'A tumor that arises from the meninges — membranes surrounding brain and spinal cord.' },
  pituitary:  { color: 'accent', desc: 'A tumor that forms in the pituitary gland at the base of the brain.' },
  no_tumor:   { color: 'green',  desc: 'No tumor detected in this MRI scan.' },
}

export default function ResultsPage() {
  const { id } = useParams()
  const [scan,    setScan]    = useState(null)
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState(null)
  const [active,  setActive]  = useState('gradcam') // which overlay is shown

  useEffect(() => {
    scansApi.get(id)
      .then(r => setScan(r.data))
      .catch(e => setError(e.response?.data?.detail || 'Failed to load result'))
      .finally(() => setLoading(false))
  }, [id])

  if (loading) return <div className={styles.center}><Spinner size={36} /></div>
  if (error)   return <div className={styles.center}><ErrorMessage message={error} /></div>
  if (!scan)   return null

  const cls       = scan.predicted_class?.toLowerCase()
  const clsInfo   = CLASS_INFO[cls] || { color: 'gray', desc: '' }
  const confidence = Math.round((scan.confidence || 0) * 100)

  const IMAGES = [
    { key: 'original',  label: 'Original MRI',     url: scan.image_url },
    { key: 'mask',      label: 'Pred. mask',        url: scan.mask_url },
    { key: 'gradcam',   label: 'Grad-CAM',          url: scan.gradcam_url },
    { key: 'overlay',   label: 'Mask overlay',      url: scan.mask_overlay_url },
    { key: 'gcoverlay', label: 'Grad-CAM overlay',  url: scan.gradcam_overlay_url },
  ]

  return (
    <div className={styles.page}>
      {/* Top bar */}
      <div className={styles.topBar}>
        <Link to="/history" className={styles.backLink}>← Back to history</Link>
        <Button variant="outline" size="sm" onClick={() => window.print()}>Export PDF</Button>
      </div>

      <div className={styles.layout}>
        {/* Left — images */}
        <div className={styles.imageSection}>
          {/* Main viewer */}
          <div className={styles.mainViewer}>
            {IMAGES.map(img => (
              <img
                key={img.key}
                src={`${API_BASE}${img.url}`}
                alt={img.label}
                className={`${styles.viewerImg} ${active === img.key ? styles.visible : ''}`}
              />
            ))}
            <div className={styles.viewerLabel}>
              {IMAGES.find(i => i.key === active)?.label}
            </div>
          </div>

          {/* Thumbnail strip */}
          <div className={styles.thumbStrip}>
            {IMAGES.map(img => (
              <button
                key={img.key}
                className={`${styles.thumb} ${active === img.key ? styles.thumbActive : ''}`}
                onClick={() => setActive(img.key)}
                title={img.label}
              >
                <img src={`${API_BASE}${img.url}`} alt={img.label} />
                <span>{img.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Right — result panel */}
        <div className={styles.resultPanel}>
          {/* Classification result */}
          <Card className={styles.resultCard}>
            <p className={styles.resultMeta}>Predicted class</p>
            <div className={styles.resultClass}>
              <Badge label={scan.predicted_class} color={clsInfo.color} />
              {cls === 'no_tumor' && (
                <span className={styles.congratsMsg}>🎉 Congratulations!</span>
              )}
            </div>
            <p className={styles.classDesc}>{clsInfo.desc}</p>

            <div className={styles.confRow}>
              <span className={styles.confLabel}>Confidence</span>
              <span className={styles.confVal}>{confidence}%</span>
            </div>
            <div className={styles.confBar}>
              <div
                className={styles.confFill}
                style={{ width: `${confidence}%`, '--c': confidence > 80 ? 'var(--accent)' : confidence > 50 ? 'var(--orange)' : 'var(--red)' }}
              />
            </div>
          </Card>

          {/* Segmentation metrics */}
          <Card className={styles.metricsCard}>
            <p className={styles.cardLabel}>Segmentation metrics</p>
            <div className={styles.metricsGrid}>
              <MetricItem label="Dice Score"  value={scan.dice_score?.toFixed(4)  ?? '—'} />
              <MetricItem label="IoU"         value={scan.iou?.toFixed(4)          ?? '—'} />
              <MetricItem label="Tumor found" value={scan.tumor_detected ? 'Yes' : 'No'} />
            </div>
          </Card>

          {/* Scan metadata */}
          <Card className={styles.metaCard}>
            <p className={styles.cardLabel}>Scan info</p>
            <table className={styles.metaTable}>
              <tbody>
                <tr><td>Scan ID</td>    <td>#{scan.id}</td></tr>
                <tr><td>Filename</td>   <td>{scan.original_filename || '—'}</td></tr>
                <tr><td>Analyzed</td>   <td>{new Date(scan.created_at).toLocaleString()}</td></tr>
                <tr><td>Model seg.</td> <td>ResUNet</td></tr>
                <tr><td>Model clf.</td> <td>ResNet-18</td></tr>
              </tbody>
            </table>
          </Card>

          {/* XAI explanation */}
          <Card className={styles.xaiCard}>
            <p className={styles.cardLabel}>XAI — Grad-CAM</p>
            <p className={styles.xaiText}>
              The heatmap highlights regions that most influenced the model's prediction.
              Warmer colors (red/yellow) indicate higher attention — these correspond
              to diagnostically relevant features in the MRI scan.
            </p>
            <button
              className={styles.xaiSwitch}
              onClick={() => setActive('gradcam')}
            >
              View Grad-CAM heatmap →
            </button>
          </Card>
        </div>
      </div>
    </div>
  )
}

function MetricItem({ label, value }) {
  return (
    <div className={styles.metricItem}>
      <span className={styles.metricVal}>{value}</span>
      <span className={styles.metricLabel}>{label}</span>
    </div>
  )
}