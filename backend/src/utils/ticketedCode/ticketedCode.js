import { createHash } from 'node:crypto'

// What we store for a login code. It can only be worked out again with both the code from the link
// and the ticket in the browser, so the link alone is worth nothing.
export const ticketedCode = (code, ticket) => createHash('sha256').update(`${ticket}:${code}`).digest('hex')
