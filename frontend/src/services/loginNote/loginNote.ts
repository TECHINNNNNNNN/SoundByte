// The login itself is in cookies that no script can read, not even ours. So next to them the site keeps
// a note that someone is logged in. All tabs share it, and it changes every time the cookies do.
const KEY = 'patongko_login'
const LEAVING = 'leaving'

// Only used when the browser blocks localStorage
let ownCopy: string | null = null

export const readNote = (): string | null => {
  try {
    return localStorage.getItem(KEY)
  } catch {
    return ownCopy
  }
}

const write = (note: string | null) => {
  ownCopy = note
  try {
    if (note === null) localStorage.removeItem(KEY)
    else localStorage.setItem(KEY, note)
  } catch {
    // This tab still has its own copy
  }
}

export const noteLogin = () => write(`since ${Date.now()}`)
export const noteLogout = () => write(null)

// They want to log out, but the server hasn't taken the cookies away yet
export const noteLeaving = () => write(LEAVING)
export const isLeaving = () => readNote() === LEAVING

// "Seems", because only the server knows for sure
export const seemsLoggedIn = () => readNote() !== null && !isLeaving()

// Runs the callback when another tab logs in, logs out or renews. Returns a way to stop.
export const onOtherTabChange = (callback: () => void): (() => void) => {
  const listener = (event: StorageEvent) => {
    if (event.key === KEY || event.key === null) callback()
  }
  window.addEventListener('storage', listener)
  return () => window.removeEventListener('storage', listener)
}
