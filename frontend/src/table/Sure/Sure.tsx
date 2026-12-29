import { useState } from 'react'
import Hand from '../Hand/Hand'
import pens from '../Hand/Hand.module.css'
import styles from './Sure.module.css'

interface Props {
  question: string
  yes?: string
  no?: string
  onYes: () => Promise<void>
  onNo: () => void
}

// Asks before something is gone for good
export default function Sure({ question, yes = 'Yes, throw it away', no = 'No, keep it', onYes, onNo }: Props) {
  const [isBusy, setIsBusy] = useState(false)

  const goAhead = async () => {
    setIsBusy(true)
    await onYes()
    setIsBusy(false)
  }

  return (
    <div
      role="group"
      aria-label={question}
      className={`${styles.sure} animate-appear motion-reduce:animate-none`}
    >
      <p className={`${styles.question} ${pens.pen}`}>
        <Hand>{question}</Hand>
      </p>
      <button type="button" className={`${pens.blue} ${pens.pen}`} disabled={isBusy} onClick={goAhead}>
        <span className={pens.underlined}>
          <Hand>{isBusy ? 'One moment' : yes}</Hand>
        </span>
      </button>
      {/* The safe answer is the one that Enter picks */}
      <button type="button" className={`${pens.blue} ${pens.pen}`} disabled={isBusy} onClick={onNo} autoFocus>
        <span className={pens.underlined}>
          <Hand>{no}</Hand>
        </span>
      </button>
    </div>
  )
}
