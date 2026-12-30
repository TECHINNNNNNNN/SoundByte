import { useRef } from 'react'
import type { Track } from '../usePlayer/usePlayer'
import { useScene } from '../SceneContext/SceneContext'
import { useTable } from '../TableContext/TableContext'
import { useRing } from '../useRing/useRing'
import Dial from './Dial/Dial'
import Handset from './Handset/Handset'
import styles from './Telephone.module.css'

interface Props {
  /** Null when there's no episode yet, and undefined while we don't know. */
  newest?: Track | null
  /** Nobody sees it ring before the table is laid. */
  canRing: boolean
}

// The old telephone plays the newest episode, and stops whatever is playing
export default function Telephone({ newest, canRing }: Props) {
  const { player } = useTable()
  const tall = useScene().name === 'tall'
  const handsetRef = useRef<HTMLImageElement>(null)
  useRing(handsetRef, canRing ? newest : null, player.playing)

  const press = () => (player.playing ? player.stop() : newest && player.toggle(newest))
  const label = player.playing
    ? 'Hang up'
    : newest
      ? `Listen to the newest episode of ${newest.name}`
      : newest === null
        ? 'No episodes yet'
        : 'Telephone'

  return (
    <>
      <Handset ref={handsetRef} />
      <button
        className={`${styles.phone} ${tall ? styles.tall : ''}`}
        aria-label={label}
        disabled={!player.playing && !newest}
        onClick={press}
      />
      <Dial newest={newest} />
    </>
  )
}
