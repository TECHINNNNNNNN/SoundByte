import { useState } from 'react'
import { useAuth } from '../../../../context/AuthContext'
import digestService, { type Digest, type Draft } from '../../../../services/digest.service'
import { serverMessage } from '../../../../utils/serverMessage/serverMessage'
import { Send } from '../../../Form/Form'
import Hand from '../../../Hand/Hand'
import pens from '../../../Hand/Hand.module.css'
import { About, Trouble } from '../../../Lines/Lines'
import { nextEpisode } from '../../../nextEpisode/nextEpisode'
import PaperLink from '../../../PaperLink/PaperLink'
import { useTable } from '../../../TableContext/TableContext'
import { usePapers } from '../../../usePapers/usePapers'
import type { Written } from '../onPaper/onPaper'
import Corrected from './Corrected/Corrected'
import { differences } from './differences/differences'
import styles from './DraftShow.module.css'
import { inWords } from './inWords/inWords'
import { toChange } from './toChange/toChange'
import { toOrder } from './toOrder/toOrder'

const SOFTLY = 'animate-appear motion-reduce:animate-none'

const { timeZone } = Intl.DateTimeFormat().resolvedOptions()

// What the button does, in the same words as the show's own paper
function saveWords({ isActive, ...others }: Written) {
  if (isActive === undefined || Object.keys(others).length > 0) return 'Save the changes'
  return isActive ? 'Start it again' : 'Pause the show'
}

interface Props {
  now: Written
  /** How it was before. What's different is crossed out. */
  was?: Written
  /** The show this changes. A new one isn't there yet. */
  show?: Digest
  /** Nothing is being written anymore, so they can press the button. */
  isWhole: boolean
}

// A show, or a change to one, that the chat wrote down for you. The lines of a new one come one by one, as fast as
// they're really written. Only your own press makes it real.
export default function DraftShow({ now, was, show, isWhole }: Props) {
  const { user } = useAuth()
  const { myShows } = useTable()
  const { putBack } = usePapers()
  const [isBusy, setIsBusy] = useState(false)
  const [trouble, setTrouble] = useState('')
  if (!isWhole && trouble) setTrouble('') // They changed it, so what went wrong is about something else now

  const change = show && was && differences(was, now)
  const isSaved = change && Object.keys(change).length === 0
  const onTable = change
    ? isSaved && show
    : myShows.shows?.find(({ title, searchQuery }) => title === now.title && searchQuery === now.searchQuery)
  const before = was && inWords(was)
  // Pausing crosses out the day it would have come
  if (before && show && !show.progress && change?.isActive === false) {
    before[2] = nextEpisode(show, user?.emailVerified !== false)
  }

  const save = async () => {
    setTrouble('')
    setIsBusy(true)
    try {
      if (change) {
        await digestService.updateDigest(show.id, toChange(change))
        await myShows.look() // So its bill is right when the paper is gone
      } else {
        await myShows.order(toOrder(now as Draft, timeZone))
      }
      putBack()
    } catch (error) {
      console.error('Failed to save the show:', error)
      setTrouble(serverMessage(error))
      setIsBusy(false)
    }
  }

  return (
    <>
      {now.searchQuery && (
        <About>
          <Corrected was={was?.searchQuery} now={now.searchQuery} />
        </About>
      )}
      {inWords(now).map((line, i) => (
        <p key={i} className={`${styles.line} ${pens.pencil}`}>
          <Corrected was={before?.[i]} now={line} />
        </p>
      ))}
      <Trouble>{trouble}</Trouble>
      {isWhole && (
        <div className={SOFTLY}>
          {onTable ? (
            <PaperLink to={`/digest/${onTable.id}`} className={`${styles.ordered} ${pens.blue} ${pens.pen} ${pens.underlined}`}>
              <Hand>It's on your table</Hand>
            </PaperLink>
          ) : (
            <Send isBusy={isBusy} onClick={save}>
              {change ? saveWords(change) : 'Order this show'}
            </Send>
          )}
        </div>
      )}
    </>
  )
}
