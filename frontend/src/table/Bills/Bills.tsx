import { useLayoutEffect, useRef } from 'react'
import type { Digest } from '../../services/digest.service'
import Bill from '../Bill/Bill'
import bill1Tall from '../Bill/bill-1-tall.webp'
import bill1 from '../Bill/bill-1.webp'
import bill2Tall from '../Bill/bill-2-tall.webp'
import bill2 from '../Bill/bill-2.webp'
import bill3Tall from '../Bill/bill-3-tall.webp'
import bill3 from '../Bill/bill-3.webp'
import MoreShows from '../MoreShows/MoreShows'
import { BILL_IN_ROW, BILLS } from '../places/places'
import { useScene } from '../SceneContext/SceneContext'
import type { Box } from '../spot/spot'
import styles from './Bills.module.css'

const PICTURES: { src: string; at: Box }[] = [
  { src: bill1, at: [149, 388, 280, 328] },
  { src: bill2, at: [404, 389, 254, 327] },
  { src: bill3, at: [643, 389, 263, 327] },
]
const ROW_PICTURES = [bill1Tall, bill2Tall, bill3Tall]

// The bills on the table, one for each show. If there are more than three, the third one lists the others.
// On a phone they lie in a row that you swipe.
export default function Bills({ shows }: { shows: Digest[] }) {
  const { name } = useScene()
  const rowRef = useRef<HTMLUListElement>(null)
  const first = shows[0]?.id

  // A new show lies in front, and then the row starts at its beginning again
  useLayoutEffect(() => {
    rowRef.current?.scrollTo({ left: 0, behavior: 'instant' })
  }, [first])

  if (name === 'tall') {
    return (
      <ul ref={rowRef} className={styles.row}>
        {shows.map((show, i) => (
          <li key={show.id} className={styles.place}>
            <Bill show={show} picture={ROW_PICTURES[i % 3]} at={[0, 0, 555, 396]} place={BILL_IN_ROW} />
          </li>
        ))}
      </ul>
    )
  }

  const single = shows.length > 3 ? shows.slice(0, 2) : shows
  return (
    <>
      {single.map((show, i) => (
        <Bill key={show.id} show={show} picture={PICTURES[i].src} at={PICTURES[i].at} place={BILLS[i]} />
      ))}
      {shows.length > 3 && <MoreShows shows={shows.slice(2)} />}
    </>
  )
}
