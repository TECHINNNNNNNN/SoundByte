import { useCallback, useEffect, useRef, useState } from 'react'

export interface Track {
  id: string
  /** The show or the chat it belongs to. */
  from: string
  name: string
  src: string
}

export type Player = ReturnType<typeof usePlayer>

// Plays one thing at a time, also while you look at other papers. Stop and start again, and it goes on where it was.
export function usePlayer() {
  const [audio] = useState(() => new Audio())
  const [track, setTrack] = useState<Track | null>(null) // The last one they put on
  const [isOn, setIsOn] = useState(false)
  const [broken, setBroken] = useState<string | null>(null) // The id of one that won't play
  const loaded = useRef('')
  const upNext = useRef<Track[]>([])

  const giveUp = useCallback((id: string) => {
    loaded.current = '' // So it loads again when they try again
    setIsOn(false)
    setBroken(id)
  }, [])

  const start = useCallback(
    (next: Track, after: Track[] = []) => {
      if (loaded.current !== next.id) audio.src = next.src
      loaded.current = next.id
      upNext.current = after
      setTrack(next)
      setIsOn(true)
      setBroken(null)
      audio.play().catch((error) => {
        // Pressing Stop right away, or picking another one, ends up here too
        if (error.name !== 'AbortError') giveUp(next.id)
      })
    },
    [audio, giveUp],
  )

  const stop = useCallback(() => {
    audio.pause()
    setIsOn(false)
  }, [audio])

  // One they threw away doesn't play on, and doesn't come up later either
  const forget = useCallback(
    (id: string) => {
      upNext.current = upNext.current.filter((next) => next.id !== id)
      if (loaded.current === id) stop()
    },
    [stop],
  )

  useEffect(() => {
    const ended = () => {
      const [next, ...after] = upNext.current
      if (next) start(next, after)
      else setIsOn(false)
    }
    // Something else paused it, like a call or headphones that came off
    const paused = () => {
      if (audio.paused && !audio.ended) setIsOn(false)
    }
    // The connection can also drop halfway
    const failed = () => {
      if (loaded.current) giveUp(loaded.current)
    }
    audio.addEventListener('ended', ended)
    audio.addEventListener('pause', paused)
    audio.addEventListener('error', failed)
    return () => {
      audio.removeEventListener('ended', ended)
      audio.removeEventListener('pause', paused)
      audio.removeEventListener('error', failed)
      audio.pause()
    }
  }, [audio, start, giveUp])

  const playing = isOn ? track : null
  // `after` plays by itself once this one ends
  const toggle = (next: Track, after?: Track[]) => (playing?.id === next.id ? stop() : start(next, after))

  return { audio, track, playing, broken, stop, forget, toggle }
}
