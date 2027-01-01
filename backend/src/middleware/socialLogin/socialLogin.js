import { readTicket } from '../../utils/loginTicket/loginTicket.js'
import { wayBack } from '../../utils/wayBack/wayBack.js'

// Finishes a Google or GitHub login. If someone cancels or it goes wrong, they come back
// to our login page or the app with a reason, instead of a bare error page on the server.
export function socialLogin(passport, provider, siteUrl) {
  return (req, res, next) => {
    const sendBack = reason => res.redirect(`${wayBack(req.query.state, siteUrl)}?error=${reason}`)

    const ticket = readTicket(req)
    if (!ticket || req.query.state !== ticket) {
      console.warn(`${provider} login came back without the right ticket`)
      return sendBack('failed')
    }

    passport.authenticate(provider, { session: false }, (error, user) => {
      if (user && !error) {
        req.user = user
        return next()
      }

      if (error) console.error(`${provider} login failed:`, error)
      sendBack(!error ? 'canceled' : error.message === 'Email not found' ? 'no-email' : 'failed')
    })(req, res, next)
  }
}
