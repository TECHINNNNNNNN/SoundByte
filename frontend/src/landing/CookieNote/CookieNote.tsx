import { useState } from 'react'
import { Link } from 'react-router-dom'
import { giveAnswer } from '../../visits/cookieAnswer/cookieAnswer'
import { useCookieAnswer } from '../../visits/useCookieAnswer/useCookieAnswer'
import { useReached } from '../useReached/useReached'
import styles from './CookieNote.module.css'
import note from './note.webp'

// The orange cat asks whether Google may count them, from the prices down to the gate. He holds the note until they
// answer, and the page works as usual. On the wall he takes it back, because he's sitting there himself.
export default function CookieNote() {
  const hasReached = useReached('pricing')
  const isAsking = useCookieAnswer() === null && hasReached
  const [isHere, setIsHere] = useState(false)
  const [isPainted, setIsPainted] = useState(false)
  if (isAsking && !isHere) setIsHere(true)

  const isUp = isAsking && isPainted

  return (
    isHere && (
      <section className={`${styles.note} ${isUp ? styles.up : ''}`} inert={!isUp} aria-label="Cookies">
        <img
          src={note}
          onLoad={() => setIsPainted(true)}
          alt="We use cookies to count visits. The cat holds up the note with his paw."
        />
        {/* one paper picked up, so putting it away brings you back here */}
        <Link className={styles.cookies} to="/privacy" state={{ papers: 1 }} aria-label="More about these cookies" />
        <button className={styles.ok} onClick={() => giveAnswer('yes')} aria-label="OK" />
        <button className={styles.no} onClick={() => giveAnswer('no')} aria-label="No" />
      </section>
    )
  )
}
