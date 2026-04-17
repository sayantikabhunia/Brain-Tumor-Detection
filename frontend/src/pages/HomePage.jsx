import { Link } from 'react-router-dom'
import { Button, SectionHeader } from '../components/ui'
import styles from './HomePage.module.css'

const FEATURES = [
  { icon: '⬡', color: 'accent',  title: 'Tumor Segmentation',   desc: 'ResUNet precisely delineates tumor boundaries from MRI scans using residual connections and hybrid dice loss.' },
  { icon: '⬡', color: 'purple',  title: 'Classification',        desc: 'ResNet-18 classifies glioma, meningioma, pituitary, and no-tumor with 98.6% test accuracy.' },
  { icon: '⬡', color: 'orange',  title: 'Grad-CAM Explanations', desc: 'Visual heatmaps reveal exactly which regions drove each model decision — bridging AI and clinical trust.' },
  { icon: '⬡', color: 'green',   title: 'Full Audit Trail',      desc: 'Every scan is logged with mask, heatmap, confidence, and timestamp — exportable for clinical records.' },
]

const STATS = [
  { val: '98.6%', label: 'Test accuracy' },
  { val: '0.842', label: 'Dice score'    },
  { val: '0.766', label: 'IoU'           },
  { val: '4',     label: 'Output classes'},
]

export default function HomePage() {
  return (
    <div className={styles.page}>
      {/* Hero */}
      <section className={styles.hero}>
        <span className={styles.heroPill}>XAI · Deep Learning · MRI Analysis</span>
        <h1 className={styles.heroTitle}>
          Brain Tumor Detection<br />
          <em>Explained.</em>
        </h1>
        <p className={styles.heroSub}>
          An interpretable AI framework combining ResUNet segmentation and ResNet-18
          classification with Grad-CAM explanations — built for clinical transparency.
        </p>
        <div className={styles.heroCta}>
          <Button as={Link} to="/upload" size="lg">
            Analyze an MRI scan →
          </Button>
          <Button as={Link} to="/about" variant="outline" size="lg">
            Learn more
          </Button>
        </div>
      </section>

      {/* Stats */}
      <div className={styles.statsRow}>
        {STATS.map(({ val, label }) => (
          <div key={label} className={styles.statCard}>
            <span className={styles.statVal}>{val}</span>
            <span className={styles.statLabel}>{label}</span>
          </div>
        ))}
      </div>

      {/* Features */}
      <section className={styles.features}>
        <SectionHeader label="Capabilities" title="What this system does" />
        <div className={styles.featureGrid}>
          {FEATURES.map(({ icon, color, title, desc }) => (
            <div key={title} className={styles.featureCard}>
              <span className={`${styles.featureIcon} ${styles[`fi_${color}`]}`}>{icon}</span>
              <h3 className={styles.featureTitle}>{title}</h3>
              <p className={styles.featureDesc}>{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Pipeline diagram */}
      <section className={styles.pipeline}>
        <SectionHeader label="Pipeline" title="Two-phase inference" />
        <div className={styles.pipelineSteps}>
          {['MRI Upload', 'Preprocessing', 'Segmentation (ResUNet)', 'Grad-CAM', 'Classification (ResNet-18)', 'Result + XAI'].map((s, i, arr) => (
            <div key={s} className={styles.pipelineRow}>
              <div className={styles.pipelineStep}>
                <span className={styles.pipelineNum}>{String(i + 1).padStart(2, '0')}</span>
                <span className={styles.pipelineLabel}>{s}</span>
              </div>
              {i < arr.length - 1 && <span className={styles.pipelineArrow}>↓</span>}
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}