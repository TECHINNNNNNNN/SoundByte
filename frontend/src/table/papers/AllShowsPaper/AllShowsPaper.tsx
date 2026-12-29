import Hand from '../../Hand/Hand'
import pens from '../../Hand/Hand.module.css'
import { Fact, Title, Tools } from '../../Lines/Lines'
import PaperLink from '../../PaperLink/PaperLink'
import { useTable } from '../../TableContext/TableContext'
import Tool from '../../Tool/Tool'
import { usePages } from '../../usePages/usePages'
import NoShow from '../NoShow/NoShow'
import styles from './AllShowsPaper.module.css'

const PER_PAGE = 10

// The names of all shows, for people with more than fit on the table
export default function AllShowsPaper() {
  const { shows } = useTable().myShows
  const { page, last, shown, turn } = usePages(shows ?? [], PER_PAGE)
  if (!shows) return <NoShow />

  return (
    <>
      <Title>All your shows</Title>
      <Fact>{`${shows.length} shows${last ? `, page ${page + 1} of ${last + 1}` : ''}`}</Fact>
      <ul className={styles.list}>
        {shown.map(({ id, title }) => (
          <li key={id} className="animate-appear motion-reduce:animate-none">
            <PaperLink to={`/digest/${id}`} className={`${styles.show} ${pens.blue} ${pens.pen}`}>
              <Hand lines={1}>{title}</Hand>
            </PaperLink>
          </li>
        ))}
      </ul>
      {last > 0 && (
        <Tools>
          {page < last && (
            <Tool drawing="older" onClick={() => turn(1)}>
              Next page
            </Tool>
          )}
          {page > 0 && (
            <Tool drawing="newer" onClick={() => turn(-1)}>
              Page before
            </Tool>
          )}
        </Tools>
      )}
    </>
  )
}
