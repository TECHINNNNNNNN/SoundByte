import { randomUUID } from 'node:crypto'

// Gmail puts emails with the same subject together and folds away what it has already shown.
// Our emails are photos, so the second one looked empty. An ID of its own keeps each apart.
export const ownThread = (id = randomUUID()) => ({ 'X-Entity-Ref-ID': id })
