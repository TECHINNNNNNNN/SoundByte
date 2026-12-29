import { useRef, useState } from 'react'
import type { Digest, DigestDelivery } from '../../../../services/digest.service'
import { trackOf } from '../../../episodes/episodes'
import { Fact, Tools } from '../../../Lines/Lines'
import Sure from '../../../Sure/Sure'
import { useTable } from '../../../TableContext/TableContext'
import Tool from '../../../Tool/Tool'
import { usePages } from '../../../usePages/usePages'
import { days } from '../../../when/when'
import Episode from '../Episode/Episode'
import { PER_PAGE } from '../perPage'
import styles from './EpisodeList.module.css'

interface Props {
  show: Digest
  episodes: DigestDelivery[]
  throwAway: (episodeId: string) => Promise<void>
  back: () => void
}

// The episodes page by page, the newest first. "Throw some away" turns every "Listen" into "Throw away".
export default function EpisodeList({ show, episodes, throwAway, back }: Props) {
  const { player } = useTable()
  const listRef = useRef<HTMLUListElement>(null)
  const [isThrowing, setIsThrowing] = useState(false)
  const [asking, setAsking] = useState<string | null>(null) // The one they want to throw away

  // It opens on the page of the one that's playing
  const playing = episodes.findIndex(({ id }) => id === player.playing?.id)
  const { page, last, shown, turn } = usePages(episodes, PER_PAGE, Math.floor(Math.max(0, playing) / PER_PAGE))
  const dates = days(episodes.map(({ createdAt }) => new Date(createdAt)))
  const tracks = episodes.map((episode) => trackOf(show, episode))

  const turnPage = (by: number) => {
    turn(by)
    setAsking(null)
    listRef.current?.focus()
  }

  return (
    <>
      <Fact>
        {episodes.length === 1
          ? '1 episode'
          : `${episodes.length} episodes, ${page ? `page ${page + 1} of ${last + 1}` : 'the newest first'}`}
      </Fact>

      <ul ref={listRef} tabIndex={-1} className={`${styles.list} ${last > 0 ? styles.full : ''}`}>
        {shown.map(({ id }, n) => {
          const i = page * PER_PAGE + n
          return (
            <li key={id} className="animate-appear motion-reduce:animate-none">
              {asking === id ? (
                <Sure
                  question={`Throw ${dates[i]} away for good?`}
                  onYes={() => throwAway(id)}
                  onNo={() => setAsking(null)}
                />
              ) : (
                <Episode
                  date={dates[i]}
                  track={tracks[i]}
                  isThrowing={isThrowing}
                  // The next older one plays by itself after this one
                  onPress={() => (isThrowing ? setAsking(id) : player.toggle(tracks[i], tracks.slice(i + 1)))}
                />
              )}
            </li>
          )
        })}
      </ul>

      <Tools>
        {page < last ? (
          <Tool drawing="older" onClick={() => turnPage(1)}>
            Older
          </Tool>
        ) : (
          <span />
        )}
        {page > 0 ? (
          <Tool drawing="newer" onClick={() => turnPage(-1)}>
            Newer
          </Tool>
        ) : (
          <span />
        )}
        <Tool
          drawing={isThrowing ? 'tick' : 'bin'}
          onClick={() => {
            setIsThrowing(!isThrowing)
            setAsking(null)
          }}
        >
          {isThrowing ? 'Done' : 'Throw some away'}
        </Tool>
        <Tool drawing="back" onClick={back}>
          Back to the show
        </Tool>
      </Tools>
    </>
  )
}
