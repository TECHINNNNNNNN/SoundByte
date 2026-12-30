import { giveTicket } from '../../utils/loginTicket/loginTicket.js'

// Sends someone to Google or GitHub, with a ticket that has to come back with them
export function startLogin(passport, provider, scope) {
  return (req, res, next) => {
    passport.authenticate(provider, { scope, state: giveTicket(res) })(req, res, next)
  }
}
