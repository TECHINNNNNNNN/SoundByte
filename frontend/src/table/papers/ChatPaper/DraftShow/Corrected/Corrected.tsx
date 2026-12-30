import { Fragment } from 'react'
import Hand from '../../../../Hand/Hand'
import pens from '../../../../Hand/Hand.module.css'
import { crossOut } from '../crossOut/crossOut'

const SOFTLY = 'animate-appear motion-reduce:animate-none'

// A line the way you'd correct it with a pen: the words that changed are crossed out, with the new ones after them.
// Word for word, so the ones that stay don't move when another one changes.
export default function Corrected({ was, now }: { was?: string; now: string }) {
  return (
    <>
      <span className="sr-only">{was && was !== now ? `${now || 'Crossed out'}, it was: ${was}` : now}</span>
      <span aria-hidden="true">
        {crossOut(was ?? now, now).map(({ key, text, isOld }, i) => (
          <Fragment key={key}>
            {i > 0 && text !== ',' && ' '}
            <span className={`${SOFTLY} ${isOld ? pens.crossedOut : ''}`}>
              <Hand>{text}</Hand>
            </span>
          </Fragment>
        ))}
      </span>
    </>
  )
}
