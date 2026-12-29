import { useState } from 'react'
import digestService, { type ShowChoices } from '../../../services/digest.service'
import { Choice } from '../../Form/Form'
import { About, Title } from '../../Lines/Lines'
import { useTable } from '../../TableContext/TableContext'
import { usePapers } from '../../usePapers/usePapers'
import ShowForm from '../ShowForm/ShowForm'
import styles from './OrderPaper.module.css'

const FIRST = { now: { name: 'right away' }, time: { name: 'at a set time' } }

const { timeZone } = Intl.DateTimeFormat().resolvedOptions()
const city = timeZone.split('/').pop()!.replaceAll('_', ' ')

// The paper for a new show
export default function OrderPaper() {
  const { myShows, myPlan } = useTable()
  const { putBack } = usePapers()
  const [first, setFirst] = useState<keyof typeof FIRST>('now')
  const isFree = myPlan.plan?.hasPro === false && myShows.shows?.length === 0

  const order = async (choices: ShowChoices, form: FormData) => {
    const [preferredHour, preferredMinute] = String(form.get('time') ?? '09:00').split(':').map(Number)
    await digestService.createDigest({
      ...choices,
      timezone: timeZone,
      rightAway: first === 'now',
      preferredHour,
      preferredMinute,
    })
    await myShows.look()
    putBack()
  }

  return (
    <>
      <Title>New show</Title>
      {isFree && <About>One episode a week is free, up to 5 minutes.</About>}
      <ShowForm button="Order this show" onSend={order}>
        <Choice
          label="First one"
          name="first"
          options={FIRST}
          picked={first}
          onPick={setFirst}
          hint={
            first === 'time' && (
              <label>
                At <input type="time" name="time" required defaultValue="09:00" className={styles.time} />, {city} time
              </label>
            )
          }
        />
      </ShowForm>
    </>
  )
}
