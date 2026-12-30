import styles from './Awning.module.css'
import slab from './slab.webp'
import canvas from './canvas.webp'

// What's between the two floors: the cat sits upstairs, the price board hangs downstairs.
export default function Awning() {
  return (
    <div className={styles.awning}>
      <div className={styles.strip}>
        <img className={styles.slab} src={slab} alt="" />
        <div className={styles.hanging}>
          <img className={styles.canvas} src={canvas} alt="Patongko ปาท่องโก๋" />
        </div>
      </div>
    </div>
  )
}
