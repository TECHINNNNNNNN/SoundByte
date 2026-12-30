import Handset from '../Telephone/Handset/Handset'
import styles from './EmptyTable.module.css'

// The table with nothing of yours on it yet. It lies over your things until all of them are there, and then fades away.
// Fading the things in themselves would change the colour of the ink, because that mixes with the paper under it.
export default function EmptyTable({ photo, isGone }: { photo: string; isGone: boolean }) {
  return (
    <div className={`${styles.empty} ${isGone ? styles.gone : ''}`}>
      <img className={styles.photo} src={photo} alt="" />
      <Handset className="animate-none!" />
    </div>
  )
}
