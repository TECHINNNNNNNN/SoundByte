import { isDevelopment } from '../isDevelopment/isDevelopment.js'

// A login lives in two cookies. No script on the page can read them (httpOnly), and the browser
// only sends them along when our own site asks, never when another site does (strict).
const ACCESS = 'access_token'
const REFRESH = 'refresh_token'

const box = path => ({
  httpOnly: true,
  secure: !isDevelopment(),
  sameSite: 'strict',
  path,
})

// Every request needs the access token. Only the login routes ever get to see the refresh token.
const accessBox = () => box('/api')
const refreshBox = () => box('/api/auth')

export function giveLogin(res, { accessToken, refreshToken }) {
  res.cookie(ACCESS, accessToken, { ...accessBox(), maxAge: 15 * 60 * 1000 }) // 15 minutes
  res.cookie(REFRESH, refreshToken, { ...refreshBox(), maxAge: 7 * 24 * 60 * 60 * 1000 }) // 7 days
}

export function dropLogin(res) {
  res.clearCookie(ACCESS, accessBox())
  res.clearCookie(REFRESH, refreshBox())
}

export const readAccessToken = req => req.cookies?.[ACCESS]
export const readRefreshToken = req => req.cookies?.[REFRESH]
