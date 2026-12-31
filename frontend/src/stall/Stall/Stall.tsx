import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { useCurtain } from '../../landing/useCurtain/useCurtain'
import styles from './Stall.module.css'
import stall from './stall.webp'
import stallTall from './stall-tall.webp'

// What Patongko is and what it does, on an old sign at the dough stall. Google's login page links here.
export default function Stall() {
  const pageRef = useRef<HTMLElement>(null)
  const open = useCurtain(pageRef)

  return (
    <main ref={pageRef} className={`${styles.page} ${open ? styles.open : ''}`}>
      {/* the words painted on the sign and the note, for screen readers and Google */}
      <div className="sr-only">
        <h1>Patongko</h1>
        <p>The fried dough you eat with your morning coffee. This one you listen to.</p>
        <p>Pick a topic and get a short podcast about it in your inbox every day, week or month.</p>
        <p>
          If you log in with Google, I get your name, email, picture and account number. They run your account, nothing
          else.
        </p>
      </div>
      <div className={styles.photo}>
        <picture>
          <source media="(max-aspect-ratio: 23/20)" srcSet={stallTall} />
          <img
            src={stall}
            alt="A dough stall in the morning, with an old cardboard sign. An orange cat on a red stool watches the wok."
          />
        </picture>
        <Link className={styles.comeIn} to="/" aria-label="Come in" />
        {/* one paper picked up, so putting it away brings you back to the stall */}
        <Link className={styles.privacy} to="/privacy" state={{ papers: 1 }} aria-label="Privacy" />
      </div>
    </main>
  )
}
