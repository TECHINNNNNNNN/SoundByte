import { challengeIn } from '../loginTicket/loginTicket.js'

// Where someone goes after Google or GitHub: back to our site, or into the app.
// iPhones give an app.patongko address to the app that opened the page, and to no other.
export const wayBack = (ticket, siteUrl) => challengeIn(ticket) ? 'app.patongko:/login' : `${siteUrl}/auth/callback`
