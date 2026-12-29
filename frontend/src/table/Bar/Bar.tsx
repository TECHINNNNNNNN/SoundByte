import type { CSSProperties } from 'react'
import { minutes } from '../minutes/minutes'
import { useTable } from '../TableContext/TableContext'
import { useClock } from '../useClock/useClock'
import type { Track } from '../usePlayer/usePlayer'
import styles from './Bar.module.css'

// The line that fills up while something plays. Press it anywhere to go to that part.
export default function Bar({ track }: { track: Track }) {
  const { player } = useTable()
  const { seconds, length } = useClock(player.audio)
  const isLoaded = player.track?.id === track.id && length > 0
  const at = isLoaded ? seconds : 0

  return (
    <input
      type="range"
      className={styles.bar}
      aria-label="Where it is"
      aria-valuetext={`${minutes(at)} of ${minutes(length)}`}
      min={0}
      max={length || 1}
      value={at}
      disabled={!isLoaded}
      onChange={(event) => (player.audio.currentTime = Number(event.target.value))}
      style={{ '--at': `${(at / (length || 1)) * 100}%` } as CSSProperties}
    />
  )
}
