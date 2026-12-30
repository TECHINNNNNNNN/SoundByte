import { useState } from 'react'
import digestService, { type ShowChoices } from '../../../services/digest.service'
import { fromClock } from '../../deliveryTime/deliveryTime'
import { Choice, TimeBox } from '../../Form/Form'
import { About, Title } from '../../Lines/Lines'
import { useTable } from '../../TableContext/TableContext'
import { usePapers } from '../../usePapers/usePapers'
import ShowForm from '../ShowForm/ShowForm'

const FIRST = { now: { name: 'right away' }, time: { name: 'at a set time' } }
const NINE = '09:00'

const { timeZone } = Intl.DateTimeFormat().resolvedOptions()

// The paper for a new show
export default function OrderPaper() {
  const { myShows, myPlan } = useTable()
  const { putBack } = usePapers()
  const [first, setFirst] = useState<keyof typeof FIRST>('now')
  const isFree = myPlan.plan?.hasPro === false && myShows.shows?.length === 0

  const order = async (choices: ShowChoices, form: FormData) => {
    await digestService.createDigest({
      ...choices,
      ...fromClock(String(form.get('time') ?? NINE)),
      timezone: timeZone,
      rightAway: first === 'now',
    })
    await myShows.look()
    putBack()
  }

  return (
    <>
      <Title>New show</Title>
      {isFree && <About>One episode a week is free, up to 5 minutes.</About>}
      <ShowForm button="Order this show" onSend={order}>
        <Choice label="First one" name="first" options={FIRST} picked={first} onPick={setFirst} />
        {first === 'time' && <TimeBox label="Arrives at" defaultValue={NINE} timeZone={timeZone} />}
      </ShowForm>
    </>
  )
}
