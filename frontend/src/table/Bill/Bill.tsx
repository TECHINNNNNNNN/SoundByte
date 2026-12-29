import { useLayoutEffect, useRef, useState } from 'react'
import { useMatch } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import type { Digest } from '../../services/digest.service'
import { FREQUENCIES, styleName } from '../../utils/showStyles/showStyles'
import CutOut from '../CutOut/CutOut'
import { trackOf } from '../episodes/episodes'
import Hand from '../Hand/Hand'
import pens from '../Hand/Hand.module.css'
import { nextEpisode } from '../nextEpisode/nextEpisode'
import PaperLink from '../PaperLink/PaperLink'
import type { Place } from '../places/places'
import PlayMark from '../PlayMark/PlayMark'
import { useScene } from '../SceneContext/SceneContext'
import Sheet from '../Sheet/Sheet'
import type { Box } from '../spot/spot'
import { useTable } from '../TableContext/TableContext'
import styles from './Bill.module.css'

interface Props {
  show: Digest
  picture: string
  at: Box
  place: Place
}

// One show, written on a bill of the coffee shop
export default function Bill({ show, picture, at, place }: Props) {
  const { user } = useAuth()
  const { player } = useTable()
  const tall = useScene().name === 'tall'
  const isInHand = useMatch('/digest/:digestId/*')?.params.digestId === show.id
  const nameRef = useRef<HTMLHeadingElement>(null)
  const [longName, setLongName] = useState(false)

  // A phone has room for three lines, so a name of two leaves one for what it's about
  useLayoutEffect(() => {
    const name = nameRef.current!
    setLongName(name.offsetHeight > parseFloat(getComputedStyle(name).lineHeight) * 1.5)
  }, [show.title])

  const newest = show.deliveries?.[0]
  const isOn = player.playing?.id === newest?.id
  const style = styleName(show)
  const minutes = `${show.audioLength} min`
  const often = `Every ${FREQUENCIES[show.frequency].name}`

  return (
    <div className={`${styles.bill} ${isInHand ? styles.inHand : ''}`}>
      <CutOut src={picture} at={at} />
      <Sheet place={place}>
        <article className={tall ? styles.tall : ''}>
          <h2 ref={nameRef} className={`${styles.name} ${pens.pen}`}>
            <Hand lines={2}>{show.title}</Hand>
          </h2>
          <p className={`${styles.about} ${pens.pencil}`}>
            <Hand lines={tall ? (longName ? 1 : 2) : 3}>{show.searchQuery}</Hand>
          </p>
          <div className={`${styles.facts} ${pens.pencil}`}>
            {(tall ? [`${style}, ${minutes}`] : [style, `${often}, ${minutes}`]).map((fact) => (
              <p key={fact}>
                <Hand>{fact}</Hand>
              </p>
            ))}
            <p>
              <Hand>{nextEpisode(show, user?.emailVerified !== false)}</Hand>
            </p>
          </div>
          <PaperLink to={`/digest/${show.id}`} className={styles.open} aria-label={`Open ${show.title}`} />
          {newest && (
            <button
              className={`${styles.listen} ${pens.red}`}
              aria-label={`${isOn ? 'Stop' : 'Listen to'} ${show.title}`}
              onClick={() => player.toggle(trackOf(show, newest))}
            >
              <PlayMark isOn={isOn} />
              <span className={`${pens.underlined} ${pens.pen}`}>
                <Hand>{isOn ? 'Stop' : 'Listen'}</Hand>
              </span>
            </button>
          )}
        </article>
      </Sheet>
    </div>
  )
}
