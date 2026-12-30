import { createHash } from 'node:crypto'

// What the database keeps instead of the refresh token itself. Whoever reads the database can't log in with it.
// Passwords need a slow hash because people pick guessable ones. Nobody can guess a token, so a fast one will do.
export const hashToken = token => createHash('sha256').update(token).digest('hex')
