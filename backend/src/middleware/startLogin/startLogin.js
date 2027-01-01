import { giveTicket } from '../../utils/loginTicket/loginTicket.js'
import { isChallenge } from '../../utils/loginChallenge/loginChallenge.js'

// Sends someone to Google or GitHub, with a ticket that has to come back with them.
// The phone app adds ?challenge= to its address, the website doesn't.
export function startLogin(passport, provider, scope) {
  return (req, res, next) => {
    const { challenge } = req.query
    if (challenge !== undefined && !isChallenge(challenge)) {
      return res.status(400).json({ message: "That's not a login we know" })
    }
    passport.authenticate(provider, { scope, state: giveTicket(res, challenge) })(req, res, next)
  }
}
