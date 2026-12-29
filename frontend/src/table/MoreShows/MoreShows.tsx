import type { Digest } from '../../services/digest.service'
import bill3 from '../Bill/bill-3.webp'
import CutOut from '../CutOut/CutOut'
import Hand from '../Hand/Hand'
import pens from '../Hand/Hand.module.css'
import PaperLink from '../PaperLink/PaperLink'
import { BILLS } from '../places/places'
import Sheet from '../Sheet/Sheet'
import styles from './MoreShows.module.css'

const LINES = 8

// The third bill, when there are more shows than bills: the names of all the others
export default function MoreShows({ shows }: { shows: Digest[] }) {
  const listed = shows.length > LINES ? shows.slice(0, LINES - 1) : shows
  const rest = shows.length - listed.length

  return (
    <>
      <CutOut src={bill3} at={[643, 389, 263, 327]} />
      <Sheet place={BILLS[2]}>
        <h2 className={`${styles.name} ${pens.pen}`}>
          <Hand>{`${shows.length} more shows`}</Hand>
        </h2>
        {listed.map(({ id, title }) => (
          <PaperLink key={id} to={`/digest/${id}`} className={`${styles.show} ${pens.blue} ${pens.pen}`}>
            <Hand lines={1}>{title}</Hand>
          </PaperLink>
        ))}
        {rest > 0 && (
          <PaperLink to="/dashboard/shows" className={`${styles.show} ${pens.red} ${pens.pen}`}>
            <Hand>{`See ${rest} more`}</Hand>
          </PaperLink>
        )}
      </Sheet>
    </>
  )
}
