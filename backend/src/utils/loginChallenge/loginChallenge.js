import { createHash } from 'node:crypto'

// The app keeps a secret on the phone and only sends its hash, the challenge, along to Google.
// Whoever wants the login at the end has to show the secret itself. The standard for this is PKCE (RFC 7636).
export const challengeFor = secret => createHash('sha256').update(secret).digest('base64url')

// A SHA-256 hash in base64url always has 43 characters
export const isChallenge = text => typeof text === 'string' && /^[\w-]{43}$/.test(text)
