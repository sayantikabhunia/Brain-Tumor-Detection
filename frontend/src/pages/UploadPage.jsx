import { useState, useRef, useCallback } from 'react'
import { Button, ProgressBar, ErrorMessage, SectionHeader } from '../components/ui'
import { useInference } from '../hooks'
import styles from './UploadPage.module.css'

const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp']
const MAX_MB    = 20

export default function UploadPage() {
  const { run, stage, progress, error } = useInference()
  const [file, setFile]   = useState(null)
  const [preview, setPrev] = useState(null)
  const [dragOver, setDO] = useState(false)
  const inputRef = useRef()

  const validate = (f) => {
    if (!ACCEPTED.includes(f.type)) return 'Please upload a JPG or PNG file.'
    if (f.size > MAX_MB * 1024 * 1024) return `File too large (max ${MAX_MB} MB).`
    return null
  }

  const handleFile = useCallback((f) => {
    const err = validate(f)
    if (err) { alert(err); return }
    setFile(f)
    setPrev(URL.createObjectURL(f))
  }, [])

  const onDrop = useCallback((e) => {
    e.preventDefault(); setDO(false)
    const f = e.dataTransfer.files[0]
    if (f) handleFile(f)
  }, [handleFile])

  const onInputChange = (e) => {
    const f = e.target.files[0]
    if (f) handleFile(f)
  }

  const reset = () => { setFile(null); setPrev(null) }

  const busy = stage !== 'idle' && stage !== 'error'

  return (
    <div className={styles.page}>
      <SectionHeader
        label="Step 1 of 1"
        title="Upload MRI scan"
        description="Upload a contrast-enhanced T1-weighted MRI image. The pipeline will segment the tumor, generate a Grad-CAM heatmap, and classify the result."
      />

      {!file ? (
        <div
          className={`${styles.dropzone} ${dragOver ? styles.dragOver : ''}`}
          onDragOver={e => { e.preventDefault(); setDO(true) }}
          onDragLeave={() => setDO(false)}
          onDrop={onDrop}
          onClick={() => inputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={e => e.key === 'Enter' && inputRef.current?.click()}
          aria-label="Upload MRI image"
        >
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPTED.join(',')}
            onChange={onInputChange}
            className={styles.hiddenInput}
          />
          <span className={styles.dzIcon}>⊕</span>
          <p className={styles.dzTitle}>Drop MRI image here</p>
          <p className={styles.dzSub}>or click to browse · JPG / PNG · max {MAX_MB} MB</p>
        </div>
      ) : (
        <div className={styles.preview}>
          <div className={styles.previewImg}>
            <img src={preview} alt="MRI preview" />
            <div className={styles.previewMeta}>
              <span className={styles.metaName}>{file.name}</span>
              <span className={styles.metaSize}>{(file.size / 1024 / 1024).toFixed(2)} MB</span>
            </div>
          </div>

          <div className={styles.actions}>
            {stage === 'idle' || stage === 'error' ? (
              <>
                <Button size="lg" onClick={() => run(file)}>
                  Run pipeline →
                </Button>
                <Button variant="outline" onClick={reset}>Choose different file</Button>
              </>
            ) : (
              <div className={styles.statusBox}>
                <p className={styles.statusLabel}>{STAGE_LABEL[stage] ?? stage}</p>
                {stage === 'uploading' && (
                  <ProgressBar value={progress} label="Uploading" />
                )}
                {stage === 'processing' && (
                  <div className={styles.dots}>
                    <span /><span /><span />
                  </div>
                )}
              </div>
            )}
          </div>

          <ErrorMessage message={error} />
        </div>
      )}

      {/* Info cards */}
      <div className={styles.infoRow}>
        {INFO.map(({ icon, title, text }) => (
          <div key={title} className={styles.infoCard}>
            <span className={styles.infoIcon}>{icon}</span>
            <strong>{title}</strong>
            <p>{text}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

const STAGE_LABEL = {
  uploading:  'Uploading image…',
  processing: 'Running inference pipeline…',
  done:       'Done! Redirecting…',
}

const INFO = [
  { icon: '🔒', title: 'Private',   text: 'Images are stored securely and linked only to your account.' },
  { icon: '⚡', title: 'Fast',      text: 'End-to-end pipeline typically completes in under 10 seconds on GPU.' },
  { icon: '🧠', title: 'Accurate',  text: '98.6% classification accuracy on the BRISC 2025 test set.' },
]