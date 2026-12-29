import { useRef, type MouseEvent } from 'react'
import { Link } from 'react-router-dom'
import logInPhoto from '../../book/LogIn/book.webp'
import signUpPhoto from '../../book/SignUp/book.webp'
import { useAuth } from '../../context/AuthContext'
import { useFilm } from '../useFilm/useFilm'
import logInFilm from '../useFilm/from-wall-to-log-in.mp4'
import signUpFilm from '../useFilm/from-wall.mp4'
import styles from './Menu.module.css'
import price from './price.webp'
import signUp from './signup.webp'
import logIn from './login.webp'
import dashboard from './dashboard.webp'

const SWING = [0, 6, -4.5, 3, -1.6, 0] // degrees

// The links are things in the photo: a price tag on the fish maw and paint on the stool.
export default function Menu({ early }: { early: boolean }) {
  const { user, isLoading } = useAuth()
  const tagRef = useRef<HTMLImageElement>(null)
  const load = early && !isLoading && !user
  const playSignUp = useFilm(signUpFilm, signUpPhoto, load)
  const playLogIn = useFilm(logInFilm, logInPhoto, load)

  const goToHerDesk = (event: MouseEvent<HTMLAnchorElement>, playFilm: typeof playSignUp) => {
    // they want a new tab, so let the browser do it
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    if (playFilm(event.currentTarget)) event.preventDefault()
  }

  const swing = () => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    tagRef.current?.animate(
      SWING.map((degrees) => ({ transform: `rotate(${degrees}deg)` })),
      { duration: 1700, easing: 'ease-out' },
    )
  }

  return (
    <nav aria-label="Main">
      <a className={styles.pricing} href="#pricing" onPointerEnter={swing}>
        <img ref={tagRef} src={price} alt="Pricing" />
      </a>

      {/* the stool stays empty until we know who it is */}
      {!isLoading && user && (
        <Link className={styles.dashboard} to="/dashboard">
          <img src={dashboard} alt="Dashboard" />
        </Link>
      )}
      {!isLoading && !user && (
        <>
          <Link className={styles.signUp} to="/register" onClick={(event) => goToHerDesk(event, playSignUp)}>
            <img src={signUp} alt="Sign up" />
          </Link>
          <Link className={styles.logIn} to="/login" onClick={(event) => goToHerDesk(event, playLogIn)}>
            <img src={logIn} alt="Log in" />
          </Link>
        </>
      )}
    </nav>
  )
}
