import Hand from '../Hand/Hand'
import pens from '../Hand/Hand.module.css'
import PaperLink from '../PaperLink/PaperLink'
import { COVER, ORDER_BOOK } from '../places/places'
import { useScene } from '../SceneContext/SceneContext'
import Sheet from '../Sheet/Sheet'
import { useTable } from '../TableContext/TableContext'
import styles from './OrderBook.module.css'

const FREE = 'One episode a week is free'

// The order book: a new show on its page, and your account on its cover.
// `count` is how many shows there are, or undefined while we don't know yet.
export default function OrderBook({ count }: { count?: number }) {
  const { name } = useScene()
  const tall = name === 'tall'
  const isFree = useTable().myPlan.plan?.hasPro === false && count === 0

  return (
    <>
      <Sheet place={ORDER_BOOK[name]}>
        <PaperLink to="/dashboard/new" className={`${styles.page} ${tall ? styles.tall : ''}`}>
          <p className={`${styles.ask} ${pens.pen}`}>
            <Hand>{count ? 'What else do you want to hear about?' : 'What do you want to hear about?'}</Hand>
          </p>
          <div className={`${styles.choices} ${pens.pencil}`}>
            <p>
              <Hand>News, friends or spicy</Hand>
            </p>
            <p>
              <Hand>{tall && isFree ? FREE : '2, 5 or 10 minutes'}</Hand>
            </p>
            {!tall && (
              <p>
                <Hand>Every day, week or month</Hand>
              </p>
            )}
          </div>
          <span className={`${pens.circled} ${pens.red} ${pens.pen}`}>
            <Hand>{count === 0 ? 'Order your first show' : 'Order a show'}</Hand>
          </span>
          {!tall && isFree && (
            <p className={`${styles.free} ${pens.pencil}`}>
              <Hand>{FREE}</Hand>
            </p>
          )}
        </PaperLink>
      </Sheet>

      <Sheet place={COVER[name]}>
        <PaperLink to="/profile" className={styles.cover}>
          <span className={`${pens.underlined} ${pens.pen}`}>
            <Hand>Your account</Hand>
          </span>
        </PaperLink>
      </Sheet>
    </>
  )
}
