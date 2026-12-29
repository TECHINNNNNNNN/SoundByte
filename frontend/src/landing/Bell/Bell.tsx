import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import styles from './Bell.module.css'
import dingFile from './ding.mp3'

const SUNK = 260 // ms
const HEARD = 650

interface Props {
  to: string
  label: string
  place: string
  photo: string
  tallPhoto: string
  playFilm: (link: HTMLAnchorElement) => boolean
}

// A link with a bus bell in it. It rings first, then the film plays or the page just opens.
export default function Bell({ to, label, place, photo, tallPhoto, playFilm }: Props) {
  const navigate = useNavigate()
  const ding = useRef<HTMLAudioElement>(null)
  const leaving = useRef<number>(undefined)
  const [rung, setRung] = useState(false)

  useEffect(() => {
    // not on the page, so it can ring out while the next page opens
    ding.current = new Audio(dingFile)
    return () => clearTimeout(leaving.current)
  }, [])

  useEffect(() => {
    if (!rung) return
    const up = setTimeout(() => setRung(false), SUNK)
    return () => clearTimeout(up)
  }, [rung])

  const ring = (event: MouseEvent<HTMLAnchorElement>) => {
    // they want a new tab, so let the browser do it
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    if (leaving.current) return

    const link = event.currentTarget
    setRung(true)
    ding.current?.play().catch(() => {})
    leaving.current = setTimeout(() => {
      if (!playFilm(link)) leaving.current = setTimeout(() => navigate(to), HEARD - SUNK)
    }, SUNK)
  }

  return (
    <Link to={to} aria-label={label} className={`${styles.link} ${place} ${rung ? styles.rung : ''}`} onClick={ring}>
      <span className={styles.bell}>
        <picture>
          <source media="(max-aspect-ratio: 5/6)" srcSet={tallPhoto} />
          <img src={photo} alt="" />
        </picture>
      </span>
    </Link>
  )
}
