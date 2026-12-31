import { plannedFor } from '../plannedFor/plannedFor.js'

// Whether the planned episode of a show is paid already, because it's being made right now.
// Then nothing has to be kept for it. `making` comes from inProgress.among.
export const isPaid = (making, digest) => making.get(digest.id)?.paidFor === plannedFor(digest)
