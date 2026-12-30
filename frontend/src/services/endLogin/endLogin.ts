import { isLeaving, noteLeaving, noteLogout } from '../loginNote/loginNote.ts'
import { takeTurns } from '../takeTurns/takeTurns.ts'

// Logs out. Only the server can take the cookies away, so when it can't be reached
// the note says "leaving", and the site asks again on the next visit.
export async function endLogin(askServer: () => Promise<unknown>): Promise<void> {
  noteLeaving()

  await takeTurns(async () => {
    if (!isLeaving()) return // Someone logged in again while we waited

    try {
      await askServer()
      noteLogout()
    } catch (error) {
      console.error('Could not reach the server to log out:', error)
    }
  })
}
