import { dropLogin, giveLogin, readRefreshToken } from '../loginCookies/loginCookies.js'

// How a login travels between us and them. Whatever `give` returns goes in the answer.

// The website: only in cookies. A bad script on the page could read the answer, but never a cookie.
export const inCookies = {
  give: (res, tokens) => void giveLogin(res, tokens),
  read: readRefreshToken,
  drop: dropLogin
}

// The phone app: in the message itself. It has no web page where a bad script could run.
export const inMessage = {
  give: (res, { accessToken, refreshToken }) => {
    res.set('Cache-Control', 'no-store')
    return { accessToken, refreshToken }
  },
  read: req => req.body?.refreshToken,
  drop: () => {}
}
