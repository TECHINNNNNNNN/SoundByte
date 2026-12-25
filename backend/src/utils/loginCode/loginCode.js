import { randomBytes } from 'node:crypto'

// The one-time code a browser swaps for a login after Google or GitHub.
// Whoever has it gets in, so it has to be impossible to guess.
export const loginCode = () => randomBytes(32).toString('base64url')
