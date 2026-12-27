import styles from './Cat.module.css'
import video from './cat.mp4'

// The photo already shows the cat, so this only adds the movement.
export default function Cat() {
  return (
    <video className={styles.cat} autoPlay muted loop playsInline aria-hidden="true">
      <source media="(prefers-reduced-motion: no-preference)" src={video} type="video/mp4" />
    </video>
  )
}
