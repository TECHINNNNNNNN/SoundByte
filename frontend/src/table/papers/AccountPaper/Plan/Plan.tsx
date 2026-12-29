import { useEffect, useState } from 'react'
import { createCheckoutSession, createPortalSession } from '../../../../services/stripe'
import { serverMessage } from '../../../../utils/serverMessage/serverMessage'
import { Send } from '../../../Form/Form'
import Hand from '../../../Hand/Hand'
import pens from '../../../Hand/Hand.module.css'
import { About, Fact, Trouble } from '../../../Lines/Lines'
import { useTable } from '../../../TableContext/TableContext'
import { usage } from '../../../usage/usage'
import styles from './Plan.module.css'

const date = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })

// Your plan, what's left of this month, and the way to the payment page
export default function Plan({ firstTrouble = '' }: { firstTrouble?: string }) {
  const { plan, cantLoad, lookUp } = useTable().myPlan
  const [trouble, setTrouble] = useState(firstTrouble)
  const [isLeaving, setIsLeaving] = useState(false)

  // Back from the payment page, the browser may show this page just as they left it
  useEffect(() => {
    const cameBack = () => setIsLeaving(false)
    window.addEventListener('pageshow', cameBack)
    return () => window.removeEventListener('pageshow', cameBack)
  }, [])

  if (!plan) return <Fact>{cantLoad ? "We couldn't look up your plan" : 'One moment'}</Fact>

  const goTo = async (page: () => Promise<string>) => {
    setTrouble('')
    setIsLeaving(true)
    try {
      window.location.href = await page()
    } catch (error) {
      setTrouble(serverMessage(error))
      setIsLeaving(false)
      lookUp() // They may have a plan by now that this page doesn't show yet
    }
  }

  const { hasPro, hasSubscription, paymentFailed } = plan
  const { used, kept } = usage(plan)

  return (
    <>
      {paymentFailed && <About>{`Your card didn't go through${hasPro ? '' : ', so Pro is off'}`}</About>}
      <About>
        {hasPro
          ? 'Pro: a new episode every day, up to 10 minutes'
          : `${paymentFailed ? 'For now' : 'Free'}: one episode a week, up to 5 minutes`}
      </About>

      <Fact>{used === 100 ? 'Nothing left this month' : `You have used ${used}% of this month`}</Fact>
      <div className={`${styles.month} ${pens.pencil}`} aria-hidden="true">
        <span className={styles.used} style={{ width: `${used}%` }} />
        <span className={styles.kept} style={{ width: `${kept}%` }} />
      </div>
      {kept > 0 && <Fact>{`${kept}% is kept for your next episodes`}</Fact>}
      <Fact>{`A new month starts on ${date(plan.periodEnd)}`}</Fact>
      <Trouble>{trouble}</Trouble>

      {paymentFailed ? (
        <>
          <Send isBusy={isLeaving} onClick={() => goTo(createPortalSession)}>
            Update card
          </Send>
          <Fact>On the next page, open SoundByte Pro and choose Update payment method</Fact>
        </>
      ) : hasSubscription ? (
        <button
          className={`${styles.manage} ${pens.blue} ${pens.pen}`}
          disabled={isLeaving}
          onClick={() => goTo(createPortalSession)}
        >
          <span className={pens.underlined}>
            <Hand>{isLeaving ? 'One moment' : 'Change or cancel Pro'}</Hand>
          </span>
        </button>
      ) : (
        // Admins have Pro without paying
        !hasPro && (
          <Send isBusy={isLeaving} onClick={() => goTo(createCheckoutSession)}>
            Get Pro, $19.99 a month
          </Send>
        )
      )}
    </>
  )
}
