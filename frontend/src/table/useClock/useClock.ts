import { useCallback, useSyncExternalStore } from 'react'

const EVENTS = ['timeupdate', 'durationchange', 'seeking', 'emptied']

// How many seconds a recording has played, and how long it is. It's separate from the player, so only
// the clock is drawn again every second and not the whole table.
export function useClock(audio: HTMLAudioElement) {
  const follow = useCallback(
    (changed: () => void) => {
      EVENTS.forEach((event) => audio.addEventListener(event, changed))
      return () => EVENTS.forEach((event) => audio.removeEventListener(event, changed))
    },
    [audio],
  )

  const seconds = useSyncExternalStore(follow, () => Math.floor(audio.currentTime))
  const length = useSyncExternalStore(follow, () => (Number.isFinite(audio.duration) ? Math.floor(audio.duration) : 0))
  return { seconds, length }
}
