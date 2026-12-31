import { useEffect, useRef, useState } from 'react'
import signUpPhoto from '../../book/SignUp/book.webp'
import { useAuth } from '../../context/AuthContext'
import { WANTS_PRO } from '../../utils/proWish/proWish'
import Bell from '../Bell/Bell'
import { useFilm } from '../useFilm/useFilm'
import film from '../useFilm/from-board.mp4'
import styles from './Prices.module.css'
import board from './board.webp'
import boardTall from './board-tall.webp'
import bellFree from './bell-free.webp'
import bellFreeTall from './bell-free-tall.webp'
import bellPro from './bell-pro.webp'
import bellProTall from './bell-pro-tall.webp'

// The price board, with a bell for each plan. People who are logged in go to their own pages.
export default function Prices({ showBoard }: { showBoard: boolean }) {
  const { user, isLoading } = useAuth()
  const pricesRef = useRef<HTMLElement>(null)
  const [seen, setSeen] = useState(false)
  const play = useFilm(film, signUpPhoto, seen && !isLoading && !user)

  // the film starts in full light, so once the lights are going off the page just opens
  const playFilm = (link: HTMLAnchorElement) => {
    const dark = Number(getComputedStyle(link.offsetParent!, '::after').opacity)
    return dark < 0.1 && play(link)
  }

  // the film is big, so it waits until they scroll down here
  useEffect(() => {
    const watcher = new IntersectionObserver(([prices]) => prices.isIntersecting && setSeen(true))
    watcher.observe(pricesRef.current!)
    return () => watcher.disconnect()
  }, [])

  return (
    <section ref={pricesRef} id="pricing" className={styles.prices}>
      <h2 className="sr-only">Pricing</h2>
      <div className={styles.board}>
        {showBoard && (
          <picture>
            <source media="(max-aspect-ratio: 5/6)" srcSet={boardTall} />
            <img src={board} alt="An old price board above a black coffee and a full breakfast set." />
          </picture>
        )}
        <Bell
          to={user ? '/dashboard' : '/register'}
          label="Start free: one episode a week, up to 5 minutes"
          place={styles.free}
          photo={bellFree}
          tallPhoto={bellFreeTall}
          playFilm={playFilm}
        />
        <Bell
          to={user ? '/profile' : `/register${WANTS_PRO}`}
          label="Get Pro, $19.99 a month: a new episode every day, up to 10 minutes"
          place={styles.pro}
          photo={bellPro}
          tallPhoto={bellProTall}
          playFilm={playFilm}
        />
      </div>
    </section>
  )
}
