import { useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import api from '../../services/api'
import { serverMessage } from '../../utils/serverMessage/serverMessage'
import CutOut from '../CutOut/CutOut'
import Hand from '../Hand/Hand'
import pens from '../Hand/Hand.module.css'
import PaperLink from '../PaperLink/PaperLink'
import { SLIP } from '../places/places'
import { useScene } from '../SceneContext/SceneContext'
import Sheet from '../Sheet/Sheet'
import { useTable } from '../TableContext/TableContext'
import { pickNote } from './pickNote/pickNote'
import slipTall from './slip-tall.webp'
import slip from './slip.webp'
import styles from './Slip.module.css'

const SENDING = 'One moment'
const SENT = 'Sent. Look in your inbox, and in spam'

// The back of a calendar page, stuck under the telephone when something needs you
export default function Slip() {
  const { user, checkAuth } = useAuth()
  const { myShows, myPlan, player } = useTable()
  const { name } = useScene()
  const [answer, setAnswer] = useState('') // What came of sending a new link

  const { shows, cantLoad, failed } = myShows
  const note = pickNote({
    cantLoad,
    cantPlay: player.broken !== null,
    episodeFailed: failed !== null,
    emailConfirmed: user?.emailVerified !== false,
    cardDeclined: Boolean(myPlan.plan?.paymentFailed),
    hasPro: Boolean(myPlan.plan?.hasPro),
    shows: shows ?? [],
  })
  if (!note) return null

  const sendLink = async () => {
    setAnswer(SENDING)
    try {
      const { data } = await api.post<{ alreadyConfirmed?: boolean }>('/auth/send-confirm-email')
      // They confirmed in another tab, so this one is out of date
      if (data.alreadyConfirmed) await Promise.all([checkAuth(), myShows.look()])
      setAnswer(SENT)
    } catch (error) {
      console.error('Failed to send the link:', error)
      setAnswer(serverMessage(error))
    }
  }

  const tall = name === 'tall'
  const said = note.does === 'send link' && answer
  const words = (
    <>
      <p className={`${styles.text} ${pens.pencil}`}>
        <Hand>{said || (tall ? note.short : note.text)}</Hand>
      </p>
      {note.act && !said && (
        <p className={`${styles.act} ${pens.red} ${pens.pen}`}>
          <span className={pens.underlined}>
            <Hand>{note.act}</Hand>
          </span>
        </p>
      )}
    </>
  )

  const look = `${styles.slip} ${tall ? styles.tall : ''}`
  const opens = note.does === 'open account' ? '/profile' : note.does === 'show why' && `/digest/${failed?.showId}`
  const press = note.does === 'look again' ? myShows.look : note.does === 'send link' && !said && sendLink

  return (
    <>
      <CutOut src={tall ? slipTall : slip} at={tall ? [80, 370, 350, 165] : [400, 180, 220, 195]} />
      <Sheet place={SLIP[name]}>
        {opens ? (
          <PaperLink to={opens} className={look}>
            {words}
          </PaperLink>
        ) : press ? (
          <button className={look} onClick={press}>
            {words}
          </button>
        ) : (
          <div role="status" className={look}>
            {words}
          </div>
        )}
      </Sheet>
    </>
  )
}
