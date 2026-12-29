import type { ReactNode } from 'react'
import Paper from '../Paper/Paper'
import { usePapers } from '../usePapers/usePapers'
import styles from './InHand.module.css'
import type { Sheet } from './turn/turn'

// What you have in your hand, with the table out of the light behind it
export default function InHand({ sheets }: { sheets: Sheet<ReactNode>[] }) {
  const { putBack } = usePapers()
  const isHolding = sheets.some(({ isLeaving }) => !isLeaving)

  return (
    <>
      <div className={`${styles.dark} ${isHolding ? styles.holding : ''}`} />
      {sheets.map(({ path, content, isFirst, isLeaving }) => (
        <Paper key={path} path={path} isFirst={isFirst} isLeaving={isLeaving} putBack={putBack}>
          {content}
        </Paper>
      ))}
    </>
  )
}
