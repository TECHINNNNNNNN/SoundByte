import { isLeaving, noteLogin, noteLogout, readNote, seemsLoggedIn } from '../loginNote/loginNote.ts'
import { takeTurns } from '../takeTurns/takeTurns.ts'

// Gets new tokens after a request came back with a 401. Tells whether it's worth asking again.
export async function renewLogin(askServer: () => Promise<unknown>): Promise<boolean> {
  const before = readNote()

  return takeTurns(async () => {
    // Another tab renewed, logged in or logged out while we waited, so there's nothing left to do
    if (readNote() !== before) return seemsLoggedIn()

    try {
      await askServer()
    } catch (error) {
      // Only a 401 means the login is over. Anything else may just be a bad moment.
      if ((error as { response?: { status: number } }).response?.status === 401) noteLogout()
      return false
    }

    // They pressed "Log out" meanwhile. That gets the next turn, and takes the new cookies away.
    if (isLeaving()) return false

    noteLogin()
    return true
  })
}
