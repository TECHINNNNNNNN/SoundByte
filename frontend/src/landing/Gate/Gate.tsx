import { Link } from 'react-router-dom'
import styles from './Gate.module.css'
import gate from './gate.webp'
import gateTall from './gate-tall.webp'

// The end of the page: the shop is closed, and the credits are a note on its gate.
export default function Gate() {
  return (
    <footer className={styles.gate}>
      <div className={styles.photo}>
        <picture>
          <source media="(max-aspect-ratio: 5/6)" srcSet={gateTall} />
          <img
            src={gate}
            loading="lazy"
            alt="The shop's folding gate at night, locked, with a note on it. The orange cat sleeps behind it."
          />
        </picture>
        {/* the words painted on the note, for screen readers and Google */}
        <div className="sr-only">
          <h2 lang="th">ร้านปิดแล้ว</h2>
          <p>I'm Boom. I learn best by listening, so I made this.</p>
          <p>The cats, the voices and this handwriting are AI.</p>
          <p>It used to be called SoundByte.</p>
        </div>
        <a className={styles.github} href="https://github.com/TECHINNNNNNNN/Patongko" aria-label="GitHub" />
        <a
          className={styles.linkedin}
          href="https://www.linkedin.com/in/techin-chompooborisuth-396b19268"
          aria-label="LinkedIn"
        />
        {/* one paper picked up, so putting it away brings you back to the gate */}
        <Link className={styles.privacy} to="/privacy" state={{ papers: 1 }} aria-label="Privacy" />
      </div>
    </footer>
  )
}
