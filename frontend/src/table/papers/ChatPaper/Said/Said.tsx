import type { Message } from '../../../../services/conversation.service'
import Hand from '../../../Hand/Hand'
import pens from '../../../Hand/Hand.module.css'
import PlayRow from '../../../PlayRow/PlayRow'
import { splitAnswer } from '../splitAnswer/splitAnswer'
import styles from './Said.module.css'

interface Props {
  message: Pick<Message, 'id' | 'role' | 'content' | 'audioUrl'>
  talkId: string
  /** Still being written. */
  isComing?: boolean
}

// One thing that was said: your question in pen, or the answer in pencil, with its clip if it has one
export default function Said({ message: { id, role, content, audioUrl }, talkId, isComing }: Props) {
  if (role === 'user') {
    return (
      <h3 className={`${styles.question} ${pens.pen} animate-appear motion-reduce:animate-none`}>
        <Hand>{content}</Hand>
      </h3>
    )
  }

  return (
    <div className={styles.answer}>
      {splitAnswer(content, isComing).map((paragraph, i) => (
        <p key={i}>
          {paragraph.map(({ text, isBold, link }, n) =>
            link ? (
              <a
                key={n}
                href={link}
                target="_blank"
                rel="noopener noreferrer"
                className={`${styles.link} ${pens.blue} ${pens.pen} animate-appear motion-reduce:animate-none`}
              >
                <Hand>{text}</Hand>
              </a>
            ) : (
              <span key={n} className={`${pens.pencil} ${isBold ? styles.bold : ''}`}>
                <Hand grows>{text}</Hand>
              </span>
            ),
          )}
        </p>
      ))}
      {audioUrl && (
        <div className="animate-appear motion-reduce:animate-none">
          <PlayRow track={{ id, from: talkId, name: 'Your clip', src: audioUrl }}>Listen to the clip</PlayRow>
        </div>
      )}
    </div>
  )
}
