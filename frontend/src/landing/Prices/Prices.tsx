import { useAuth } from '../../context/AuthContext'
import Bell from '../Bell/Bell'
import styles from './Prices.module.css'
import board from './board.webp'
import boardTall from './board-tall.webp'
import bellFree from './bell-free.webp'
import bellFreeTall from './bell-free-tall.webp'
import bellPro from './bell-pro.webp'
import bellProTall from './bell-pro-tall.webp'

// The price board, with a bell for each plan. People who are logged in go to their own pages.
export default function Prices({ showBoard }: { showBoard: boolean }) {
  const { user } = useAuth()

  return (
    <section id="pricing" className={styles.prices}>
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
        />
        <Bell
          to={user ? '/profile' : '/register'}
          label="Get Pro, $19.99 a month: a new episode every day, up to 10 minutes"
          place={styles.pro}
          photo={bellPro}
          tallPhoto={bellProTall}
        />
      </div>
    </section>
  )
}
