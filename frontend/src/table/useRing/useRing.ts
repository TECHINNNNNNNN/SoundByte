import { useEffect, type RefObject } from 'react'
import type { Track } from '../usePlayer/usePlayer'

const HEARD = 'newestHeard' // Where this browser remembers the last new episode they played
const SHAKES = 45

// Some browsers are set to remember nothing, and then it just rings every time
const lastHeard = () => {
  try {
    return localStorage.getItem(HEARD)
  } catch {
    return null
  }
}
const remember = (id: string) => {
  try {
    localStorage.setItem(HEARD, id)
  } catch {
    return
  }
}

// The bell inside shakes the handset: it hops on the hook, starts softly and dies out
const shaking = () =>
  Array.from({ length: SHAKES }, (_, i) => {
    const force = Math.min(1, i / 4, (SHAKES - 1 - i) / 10)
    const hop = i % 2 ? 0.35 + Math.random() * 0.4 : 0
    const tilt = (Math.random() - 0.5) * 0.3
    return { transform: `translateY(${-hop * force}%) rotate(${tilt * force}deg)` }
  })

// The telephone rings twice, without a sound, when there's an episode they haven't played yet
export function useRing(
  handset: RefObject<HTMLImageElement | null>,
  newest: Track | null | undefined,
  playing: Track | null,
) {
  const id = newest?.id
  const isPlaying = id !== undefined && playing?.id === id

  useEffect(() => {
    if (isPlaying) remember(id)
  }, [isPlaying, id])

  useEffect(() => {
    if (!id || lastHeard() === id) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const rings = [400, 2600].map((delay) => handset.current!.animate(shaking(), { duration: 1000, delay }))
    return () => rings.forEach((ring) => ring.cancel())
  }, [handset, id])
}
