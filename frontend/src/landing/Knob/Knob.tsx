import styles from './Knob.module.css'
import knob from './knob.webp'
import lamp from './lamp.jpg'
import boxOn from './box-on.jpg'

// An invisible button, with the parts that change lying over it.
export default function Knob({ on, onPress }: { on: boolean; onPress: () => void }) {
  return (
    <>
      <button type="button" className={styles.button} aria-label="Press play" aria-pressed={on} onClick={onPress} />
      <img className={styles.lamp} src={lamp} alt="" />
      <img className={styles.knob} src={knob} alt="" />
      <img className={styles.boxOn} src={boxOn} alt="" />
    </>
  )
}
