import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import styles from './Menu.module.css'
import price from './price.webp'
import signUp from './signup.webp'
import logIn from './login.webp'
import dashboard from './dashboard.webp'

const SWING = [0, 6, -4.5, 3, -1.6, 0] // degrees

// The links are things in the photo: a price tag on the fish maw and paint on the stool.
export default function Menu() {
  const { user, isLoading } = useAuth()
  const tagRef = useRef<HTMLImageElement>(null)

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
          <Link className={styles.signUp} to="/register">
            <img src={signUp} alt="Sign up" />
          </Link>
          <Link className={styles.logIn} to="/login">
            <img src={logIn} alt="Log in" />
          </Link>
        </>
      )}
    </nav>
  )
}
