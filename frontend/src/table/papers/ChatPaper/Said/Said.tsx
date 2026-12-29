import type { Message } from '../../../../services/conversation.service'
import Hand from '../../../Hand/Hand'
import pens from '../../../Hand/Hand.module.css'
import PlayRow from '../../../PlayRow/PlayRow'
import { splitAnswer } from '../splitAnswer/splitAnswer'
import styles from './Said.module.css'

interface Props {
  message: Message
  /** Already on the paper as its title. */
  isTitle: boolean
}

// One thing that was said: your question in pen, or the answer in pencil, with its clip if it has one
export default function Said({ message: { id, conversationId, role, content, audioUrl }, isTitle }: Props) {
  if (isTitle) return null
  if (role === 'user') {
    return (
      <h3 className={`${styles.question} ${pens.pen} animate-appear motion-reduce:animate-none`}>
        <Hand>{content}</Hand>
      </h3>
    )
  }

  return (
    <div className={`${styles.answer} animate-appear motion-reduce:animate-none`}>
      {splitAnswer(content).map((paragraph, i) => (
        <p key={i}>
          {paragraph.map(({ text, isBold, link }, n) =>
            link ? (
              <a
                key={n}
                href={link}
                target="_blank"
                rel="noopener noreferrer"
                className={`${styles.link} ${pens.blue} ${pens.pen}`}
              >
                <Hand>{text}</Hand>
              </a>
            ) : (
              <span key={n} className={`${pens.pencil} ${isBold ? styles.bold : ''}`}>
                <Hand>{text}</Hand>
              </span>
            ),
          )}
        </p>
      ))}
      {audioUrl && (
        <PlayRow track={{ id, from: conversationId, name: 'Your clip', src: audioUrl }}>Listen to the clip</PlayRow>
      )}
    </div>
  )
}
