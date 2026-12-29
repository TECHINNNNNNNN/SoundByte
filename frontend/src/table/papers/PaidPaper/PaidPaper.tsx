import { useEffect, useState } from 'react'
import { getSubscriptionStatus } from '../../../services/stripe'
import { waitForPro } from '../../../utils/waitForPro/waitForPro'
import { About, Title, Tools } from '../../Lines/Lines'
import { useTable } from '../../TableContext/TableContext'
import Tool from '../../Tool/Tool'

const hasPro = async () => (await getSubscriptionStatus()).hasSubscription
const pause = (ms: number) => new Promise<void>((done) => setTimeout(done, ms))

const SAYS = {
  waiting: ['Turning on Pro', 'This takes a few seconds.'],
  on: ['Pro is on', 'Thank you! You can have a new episode every day now, up to 10 minutes long.'],
  late: ['Almost there', "It's taking longer than usual. Pro comes on by itself, and you don't need to pay again."],
}

// Where the payment page sends you once you've paid
export default function PaidPaper() {
  const { myPlan, myShows } = useTable()
  const { lookUp } = myPlan
  const { look } = myShows
  const [state, setState] = useState<keyof typeof SAYS>('waiting')

  useEffect(() => {
    const page = new AbortController()
    waitForPro(hasPro, pause, page.signal).then((isOn) => {
      if (page.signal.aborted) return
      setState(isOn ? 'on' : 'late')
      lookUp()
      look() // Shows that had nothing left this month go on
    })
    return () => page.abort()
  }, [lookUp, look])

  const [title, about] = SAYS[state]
  return (
    <>
      <div role="status">
        <Title>{title}</Title>
        <About>{about}</About>
      </div>
      {state !== 'waiting' && (
        <div className="animate-appear motion-reduce:animate-none">
          <Tools>
            {state === 'on' && (
              <Tool drawing="plus" to="/dashboard/new">
                Order a show
              </Tool>
            )}
            <Tool drawing="card" to="/profile">
              Your plan
            </Tool>
          </Tools>
        </div>
      )}
    </>
  )
}
