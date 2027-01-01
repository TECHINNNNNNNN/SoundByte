import { randomBytes } from 'node:crypto'
import { isDevelopment } from '../isDevelopment/isDevelopment.js'

// A Google or GitHub login only counts in the browser that started it. That browser keeps a ticket,
// and the same ticket has to come back. Otherwise a link could log you in to a stranger's account.
const NAME = 'loginTicket'

const where = () => ({
  httpOnly: true,
  secure: !isDevelopment(),
  sameSite: 'lax',
  path: '/api/auth',
})

// A login from the phone app has its challenge behind a dot
export function giveTicket(res, challenge) {
  const number = randomBytes(32).toString('base64url') // Impossible to guess
  const ticket = challenge ? `${number}.${challenge}` : number
  res.cookie(NAME, ticket, { ...where(), maxAge: 15 * 60 * 1000 }) // 15 minutes
  return ticket
}

export const readTicket = req => req.cookies?.[NAME]

// Nothing if the login started on the website
export const challengeIn = ticket => typeof ticket === 'string' ? ticket.split('.')[1] : undefined

export const dropTicket = res => res.clearCookie(NAME, where())
