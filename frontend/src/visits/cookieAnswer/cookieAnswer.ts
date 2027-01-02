export type Answer = 'yes' | 'no'

const KEY = 'patongko_cookies'
export const YEAR = 365 * 24 * 60 * 60 // seconds

const listeners = new Set<() => void>()

// Only used when the browser blocks localStorage
let ownCopy: string | null = null

const read = () => {
  try {
    return localStorage.getItem(KEY)
  } catch {
    return ownCopy
  }
}

// Whether Google may put its cookies here. Null means we haven't asked, or that was over a year ago.
export function cookieAnswer(): Answer | null {
  const [answer, since] = (read() ?? '').split(' since ')
  if (answer !== 'yes' && answer !== 'no') return null
  return Date.now() - Number(since) < YEAR * 1000 ? answer : null
}

export function giveAnswer(answer: Answer) {
  ownCopy = `${answer} since ${Date.now()}`
  try {
    localStorage.setItem(KEY, ownCopy)
  } catch {
    // It counts until they close this tab
  }
  listeners.forEach((listener) => listener())
}

// Runs the callback when they answer, here or in another tab. Returns a way to stop.
export function onAnswer(callback: () => void) {
  const fromOtherTab = ({ key }: StorageEvent) => (key === KEY || key === null) && callback()
  listeners.add(callback)
  window.addEventListener('storage', fromOtherTab)
  return () => {
    listeners.delete(callback)
    window.removeEventListener('storage', fromOtherTab)
  }
}
