import type { ReactNode } from 'react'
import Paper from '../Paper/Paper'
import { usePapers } from '../usePapers/usePapers'
import type { Spot } from '../whereItLies/whereItLies'
import styles from './InHand.module.css'
import type { Sheet } from './turn/turn'

interface Props {
  sheets: Sheet<ReactNode>[]
  /** Where the paper of an address lies, so it can come up from there. Without it, papers fade in. */
  placeOf?: (path: string) => Spot | null
}

// What you have in your hand, with everything behind it out of the light
export default function InHand({ sheets, placeOf }: Props) {
  const { putBack } = usePapers()
  const isHolding = sheets.some(({ isLeaving }) => !isLeaving)

  return (
    <>
      <div className={`${styles.dark} ${isHolding ? styles.holding : ''}`} />
      {sheets.map(({ path, content, isFirst, isLeaving }) => (
        <Paper
          key={path}
          findSpot={() => (isFirst && placeOf ? placeOf(path) : null)}
          isLeaving={isLeaving}
          putBack={putBack}
        >
          {content}
        </Paper>
      ))}
    </>
  )
}
