import jwt from 'jsonwebtoken'

// The access token only says which login it belongs to. It's signed, so we never look up a made-up one.
export const makeAccessToken = sessionId =>
  jwt.sign({ sessionId }, process.env.JWT_SECRET, { expiresIn: '15m' })

// Which login a token belongs to, or null if it's fake or too old
export function sessionOf(token) {
  try {
    const { sessionId } = jwt.verify(token, process.env.JWT_SECRET)
    return typeof sessionId === 'string' ? sessionId : null
  } catch {
    return null
  }
}
