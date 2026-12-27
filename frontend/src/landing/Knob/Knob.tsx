import styles from './Knob.module.css'
import knob from './knob.webp'
import lamp from './lamp.jpg'
import boxOn from './box-on.jpg'

// Two invisible buttons, one over the box and one over the radio, with the parts that change lying on top.
export default function Knob({ on, onPress }: { on: boolean; onPress: () => void }) {
  return (
    <>
      <button type="button" className={styles.button} aria-label="Press play" aria-pressed={on} onClick={onPress} />
      {/* does the same, so the Tab key skips it */}
      <button type="button" className={styles.radio} aria-label="Radio" aria-pressed={on} onClick={onPress} tabIndex={-1} />
      <img className={styles.lamp} src={lamp} alt="" />
      <img className={styles.knob} src={knob} alt="" />
      <img className={styles.boxOn} src={boxOn} alt="" />
    </>
  )
}
