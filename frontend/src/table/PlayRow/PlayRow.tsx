import Bar from '../Bar/Bar'
import Clock from '../Clock/Clock'
import Hand from '../Hand/Hand'
import pens from '../Hand/Hand.module.css'
import { Trouble } from '../Lines/Lines'
import PlayMark from '../PlayMark/PlayMark'
import { useTable } from '../TableContext/TableContext'
import type { Track } from '../usePlayer/usePlayer'
import styles from './PlayRow.module.css'

interface Props {
  track: Track
  /** What pressing it does, like "Listen to the newest". */
  children: string
  /** Behind it while it isn't playing, like a date. */
  note?: string
}

// Plays one thing, with a line under it that shows how far it is
export default function PlayRow({ track, children, note }: Props) {
  const { player } = useTable()
  const isOn = player.playing?.id === track.id

  return (
    <>
      <button className={`${styles.play} ${pens.red}`} onClick={() => player.toggle(track)}>
        <PlayMark isOn={isOn} />
        <span className={`${pens.underlined} ${pens.pen}`}>
          <Hand>{isOn ? 'Stop' : children}</Hand>
        </span>
        <span className={styles.note}>{isOn ? <Clock withLength /> : note}</span>
      </button>
      <Bar track={track} />
      <Trouble>{player.broken === track.id ? "It won't play right now. Try again in a bit." : ''}</Trouble>
    </>
  )
}
