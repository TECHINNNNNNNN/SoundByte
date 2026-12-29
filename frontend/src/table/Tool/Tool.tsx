import Hand from '../Hand/Hand'
import pens from '../Hand/Hand.module.css'
import PaperLink from '../PaperLink/PaperLink'
import { DRAWINGS, type Drawing } from './drawings'
import styles from './Tool.module.css'

interface Props {
  drawing: Drawing
  children: string
  /** The paper it opens. Without it, it's a button. */
  to?: string
  onClick?: () => void
  disabled?: boolean
}

// A button on a paper: a small drawing with a word under it
export default function Tool({ drawing, children, to, onClick, disabled }: Props) {
  const look = `${styles.tool} ${pens.blue}`
  const face = (
    <>
      <svg className={pens.pen} viewBox="0 0 24 24" aria-hidden="true">
        <path d={DRAWINGS[drawing]} />
      </svg>
      <span className={pens.pen}>
        <Hand>{children}</Hand>
      </span>
    </>
  )

  if (to) {
    return (
      <PaperLink to={to} className={look}>
        {face}
      </PaperLink>
    )
  }
  return (
    <button type="button" onClick={onClick} disabled={disabled} className={look}>
      {face}
    </button>
  )
}
