import { useEffect, useId, useRef, type ReactNode } from 'react'
import pens from '../Hand/Hand.module.css'
import { useScene } from '../SceneContext/SceneContext'
import { useTable } from '../TableContext/TableContext'
import { TitleId } from '../TitleId/TitleId'
import { DRAWINGS } from '../Tool/drawings'
import styles from './Paper.module.css'
import { useGrow } from './useGrow/useGrow'
import { useKeys } from './useKeys/useKeys'
import { usePickUp } from './usePickUp/usePickUp'

// The torn top edge of a paper
const TEETH = 60
const TORN = Array.from({ length: TEETH }, (_, i) => {
  const deep = 2 + 3 * Math.abs(Math.sin(i * 12.9) * Math.cos(i * 4.1))
  return `${((i / (TEETH - 1)) * 100).toFixed(1)}% ${deep.toFixed(1)}px`
})
const clipPath = `polygon(${TORN.join()}, 100% 100%, 0 100%)`

interface Props {
  path: string
  isFirst: boolean
  isLeaving: boolean
  putBack: () => void
  children: ReactNode
}

// A paper in your hand. Escape, the X and a press next to it put it back.
export default function Paper({ path, isFirst, isLeaving, putBack, children }: Props) {
  const tall = useScene().name === 'tall'
  const { placeOf } = useTable()
  const titleId = useId()
  const hold = useRef<HTMLDivElement>(null)
  const lift = useRef<HTMLDivElement>(null)
  const shadow = useRef<HTMLDivElement>(null)
  const edge = useRef<HTMLDivElement>(null)
  const paper = useRef<HTMLDivElement>(null)
  const pressedNextToIt = useRef(false)
  const isUp = !isLeaving
  useGrow(lift, shadow, edge, paper)
  usePickUp({ hold, lift, shadow, edge, paper }, () => (isFirst ? placeOf(path) : null))
  useKeys(lift, isUp, putBack)

  // The cursor starts in the first box. On a touch screen the keyboard would cover half the paper,
  // so there you tap the box yourself.
  useEffect(() => {
    if (!isUp) return
    const canHover = window.matchMedia('(hover: hover)').matches
    const box = canHover && paper.current!.querySelector<HTMLElement>('input[type=text]')
    ;(box || paper.current!).focus({ preventScroll: true })
  }, [isUp])

  return (
    <div
      ref={hold}
      className={`${styles.hold} ${isLeaving ? styles.leaving : ''} ${tall ? styles.tall : ''}`}
      inert={!isUp}
      // Selecting text and letting go next to the paper doesn't count as a press there
      onPointerDown={(event) => (pressedNextToIt.current = event.target === event.currentTarget)}
      onClick={(event) => pressedNextToIt.current && event.target === event.currentTarget && putBack()}
    >
      <div ref={lift} className={styles.lift} role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <div ref={shadow} className={styles.shadow} />
        <div ref={edge} className={styles.edge}>
          <div ref={paper} className={styles.paper} style={{ clipPath }} tabIndex={-1}>
            <TitleId value={titleId}>{children}</TitleId>
          </div>
        </div>
        <button className={`${styles.cross} ${pens.blue}`} aria-label="Put it back on the table" onClick={putBack}>
          <svg className={pens.pen} viewBox="0 0 24 24" aria-hidden="true">
            <path d={DRAWINGS.cross} />
          </svg>
        </button>
      </div>
    </div>
  )
}
