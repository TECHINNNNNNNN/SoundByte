import CutOut from '../CutOut/CutOut'
import PaperLink from '../PaperLink/PaperLink'
import { useScene } from '../SceneContext/SceneContext'
import type { Box } from '../spot/spot'
import steam from './steam.webp'
import styles from './Teapot.module.css'

// The teapot with the yellow badge opens the chat. There's always tea, so there's always steam.
export default function Teapot() {
  const tall = useScene().name === 'tall'
  const spout: Box = tall ? [334, 2, 110, 132] : [830, -7, 100, 120]
  const look = `${styles.steam} ${tall ? styles.mirrored : ''}`

  return (
    <>
      <CutOut src={steam} at={spout} className={look} />
      <CutOut src={steam} at={spout} className={`${look} ${styles.next}`} />
      <PaperLink
        to="/playground"
        className={`${styles.teapot} ${tall ? styles.tall : ''}`}
        aria-label="Ask me anything: chat about the news"
      />
    </>
  )
}
