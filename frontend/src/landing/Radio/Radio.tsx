import { useEffect, useRef } from 'react'
import styles from './Radio.module.css'
import { loudnessAt } from './loudness/loudness'
import showFile from './show.mp3'
import clickFile from './click-off.mp3'
import speakerPhoto from './speaker.jpg'

interface Props {
  on: boolean
  onStop: () => void
  early: boolean // load the show before they press play
}

export default function Radio({ on, onStop, early }: Props) {
  const showRef = useRef<HTMLAudioElement>(null)
  const clickRef = useRef<HTMLAudioElement>(null)
  const speakerRef = useRef<HTMLImageElement>(null)

  useEffect(() => {
    const show = showRef.current
    const click = clickRef.current
    const speaker = speakerRef.current
    if (!on || !show || !click || !speaker) return

    let switchedOff = false
    let frame = 0
    let push = 0

    // halfway to the new loudness each time, so it swings instead of jumping
    const move = () => {
      push += (loudnessAt(show.currentTime) - push) * 0.5
      speaker.style.transform = `scale(${1 + push * 0.016})`
      frame = requestAnimationFrame(move)
    }

    // switching off quickly also ends up in catch, and then there is nothing left to stop
    show.play().catch(() => {
      if (!switchedOff) onStop()
    })
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) move()

    return () => {
      switchedOff = true
      cancelAnimationFrame(frame)
      speaker.style.transform = ''
      show.pause()
      show.currentTime = 0
      click.play().catch(() => {})
    }
  }, [on, onStop])

  return (
    <>
      <img ref={speakerRef} className={styles.speaker} src={speakerPhoto} alt="" />
      <audio ref={showRef} src={showFile} preload={early ? 'auto' : 'none'} onEnded={onStop} />
      <audio ref={clickRef} src={clickFile} preload="auto" />
    </>
  )
}
