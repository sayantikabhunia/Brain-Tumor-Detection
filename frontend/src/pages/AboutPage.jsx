import { SectionHeader, Card } from '../components/ui'
import styles from './AboutPage.module.css'

const TEAM = [
  { initials: 'AG', name: 'Anwesha Goswami',  role: 'B.Tech CSE' },
  { initials: 'JS', name: 'Jyotirmay Shrestha', role: 'B.Tech CSE' },
  { initials: 'SB', name: 'Sayantika Bhunia',  role: 'B.Tech CSE' },
  { initials: 'SL', name: 'Sneha Lahiri',      role: 'B.Tech CSE' },
]

const TECH = ['Python', 'PyTorch', 'Django', 'React', 'Vite', 'OpenCV', 'Albumentations', 'ResUNet', 'ResNet-18', 'Grad-CAM', 'BRISC 2025']

const TIMELINE = [
  { phase: '01', title: 'Data Preprocessing',    desc: 'MRI resize to 256×256, z-score normalization, augmentation (flip, rotation, elastic deformation, noise).' },
  { phase: '02', title: 'Tumor Segmentation',    desc: 'ResUNet with residual connections. Hybrid Binary Cross-Entropy + Dice loss. Dice: 0.8423, IoU: 0.7664.' },
  { phase: '03', title: 'Grad-CAM Heatmaps',     desc: 'Applied to segmentation model. Pixel-level visual explanations that highlight diagnostically relevant regions.' },
  { phase: '04', title: 'Tumor Classification',  desc: 'ResNet-18 on 3-channel input (MRI + mask + Grad-CAM). Train acc: 99.08%, Test acc: 98.60%.' },
  { phase: '05', title: 'Explainability (XAI)',   desc: 'Grad-CAM heatmaps for both models. LIME and SHAP planned in future work.' },
]

export default function AboutPage() {
  return (
    <div className={styles.page}>
      <SectionHeader
        label="About the project"
        title="XAI-Based Brain Tumor Detection"
        description="A B.Tech final year project from Heritage Institute of Technology, Kolkata (MAKAUT), 2025–26."
      />

      {/* Problem statement */}
      <Card className={styles.problemCard}>
        <span className={styles.cardTag}>Problem Statement</span>
        <p className={styles.problemText}>
          Manual brain tumor detection from MRI scans is time-consuming, subjective, and
          prone to inter-observer variability. While deep learning achieves high accuracy,
          its black-box nature limits clinical trust and adoption. This project addresses
          both challenges — delivering accurate automated detection with full interpretability
          via Explainable AI.
        </p>
      </Card>

      {/* Methodology */}
      <section>
        <h2 className={styles.subheading}>Methodology</h2>
        <div className={styles.timeline}>
          {TIMELINE.map(({ phase, title, desc }) => (
            <div key={phase} className={styles.timelineItem}>
              <div className={styles.timelineNum}>{phase}</div>
              <div className={styles.timelineContent}>
                <h3 className={styles.timelineTitle}>{title}</h3>
                <p className={styles.timelineDesc}>{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Results */}
      <section>
        <h2 className={styles.subheading}>Results</h2>
        <div className={styles.resultsGrid}>
          <Card className={styles.resultBlock}>
            <span className={styles.blockLabel}>Segmentation</span>
            <div className={styles.metrics}>
              <div className={styles.metric}><span className={styles.mVal}>0.8423</span><span className={styles.mLabel}>Dice Score</span></div>
              <div className={styles.metric}><span className={styles.mVal}>0.7664</span><span className={styles.mLabel}>IoU</span></div>
            </div>
          </Card>
          <Card className={styles.resultBlock}>
            <span className={styles.blockLabel}>Classification</span>
            <div className={styles.metrics}>
              <div className={styles.metric}><span className={styles.mVal}>99.08%</span><span className={styles.mLabel}>Train accuracy</span></div>
              <div className={styles.metric}><span className={styles.mVal}>98.60%</span><span className={styles.mLabel}>Test accuracy</span></div>
            </div>
          </Card>
        </div>
      </section>

      {/* Dataset */}
      <Card className={styles.datasetCard}>
        <span className={styles.cardTag}>Dataset</span>
        <p className={styles.datasetName}>BRISC 2025 — Brain Tumor Segmentation and Classification</p>
        <p className={styles.datasetDesc}>
          Contrast-enhanced T1-weighted MRI images with expert-annotated segmentation masks.
          Classes: glioma, meningioma, pituitary, no tumor.
          License: CC BY 4.0.
        </p>
      </Card>

      {/* Team */}
      <section>
        <h2 className={styles.subheading}>Team</h2>
        <div className={styles.teamGrid}>
          {TEAM.map(({ initials, name, role }) => (
            <Card key={name} className={styles.teamCard}>
              <div className={styles.avatar}>{initials}</div>
              <p className={styles.teamName}>{name}</p>
              <p className={styles.teamRole}>{role}</p>
            </Card>
          ))}
        </div>
        <Card className={styles.supervisorCard}>
          <span className={styles.cardTag}>Supervisor</span>
          <p className={styles.supervisorName}>Prof. Dr. Diganta Sengupta</p>
          <p className={styles.supervisorDept}>Department of Computer Science and Engineering</p>
          <p className={styles.supervisorInst}>Heritage Institute of Technology, Kolkata</p>
        </Card>
      </section>

      {/* Tech stack */}
      <section>
        <h2 className={styles.subheading}>Technologies</h2>
        <div className={styles.techWrap}>
          {TECH.map(t => <span key={t} className={styles.techPill}>{t}</span>)}
        </div>
      </section>
    </div>
  )
}