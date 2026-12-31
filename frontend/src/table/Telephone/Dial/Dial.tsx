import { useLayoutEffect, useRef, useState } from 'react'
import Clock from '../../Clock/Clock'
import pens from '../../Hand/Hand.module.css'
import { useScene } from '../../SceneContext/SceneContext'
import { useTable } from '../../TableContext/TableContext'
import type { Track } from '../../usePlayer/usePlayer'
import styles from './Dial.module.css'

// The card in the middle of the dial, with what the telephone does when you press it.
// Only for the eyes: the telephone itself has a label.
export default function Dial({ newest }: { newest?: Track | null }) {
  const { player } = useTable()
  const tall = useScene().name === 'tall' // Too small for more than one word
  const nameRef = useRef<HTMLElement>(null)
  const [tooLong, setTooLong] = useState('')
  const name = newest?.name ?? ''

  // A name only goes on the card if all of it fits there
  useLayoutEffect(() => {
    const box = nameRef.current
    if (!box) return
    const lineHeight = parseFloat(getComputedStyle(box).lineHeight)
    if (box.offsetHeight > lineHeight * 2.2 || box.scrollWidth > box.clientWidth) setTooLong(name)
  }, [name, player.playing, tall])

  return (
    <div className={`${styles.dial} ${tall ? styles.tall : ''} ${player.playing ? styles.busy : ''} ${pens.pen}`} aria-hidden="true">
      {player.playing ? (
        <>
          <b>Hang up</b>
          {!tall && (
            <small>
              <Clock />
            </small>
          )}
        </>
      ) : newest ? (
        <>
          <b>Listen</b>
          {!tall && <small ref={nameRef}>{tooLong === name ? 'to the newest' : name}</small>}
        </>
      ) : (
        newest === null && !tall && <small>No episodes yet</small>
      )}
    </div>
  )
}
