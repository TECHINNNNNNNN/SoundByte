import Bar from '../../../Bar/Bar'
import Clock from '../../../Clock/Clock'
import Hand from '../../../Hand/Hand'
import pens from '../../../Hand/Hand.module.css'
import { Trouble } from '../../../Lines/Lines'
import PlayMark from '../../../PlayMark/PlayMark'
import { useTable } from '../../../TableContext/TableContext'
import type { Track } from '../../../usePlayer/usePlayer'
import styles from './Episode.module.css'

interface Props {
  date: string
  track: Track
  isThrowing: boolean
  onPress: () => void
}

// One line of the list: the date in pencil and what you can press in red, like dishes and prices on an old menu
export default function Episode({ date, track, isThrowing, onPress }: Props) {
  const { player } = useTable()
  const isOn = player.playing?.id === track.id
  const what = isThrowing ? 'Throw away' : isOn ? 'Stop' : 'Listen'

  return (
    <>
      <button className={styles.episode} aria-label={`${what}: ${date}`} onClick={onPress}>
        <span className={pens.pencil}>
          <Hand>{date}</Hand>
          {isOn && (
            <span className={styles.clock}>
              <Clock />
            </span>
          )}
        </span>
        <span className={`${styles.do} ${pens.red}`}>
          {!isThrowing && <PlayMark isOn={isOn} />}
          <span className={`${pens.underlined} ${pens.pen}`}>
            <Hand>{what}</Hand>
          </span>
        </span>
      </button>
      {isOn && <Bar track={track} />}
      <Trouble>{player.broken === track.id ? "It won't play right now. Try again in a bit." : ''}</Trouble>
    </>
  )
}
