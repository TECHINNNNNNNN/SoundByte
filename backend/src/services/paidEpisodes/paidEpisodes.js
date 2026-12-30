const paid = new Map()
const dateOf = ({ nextGenerationAt }) => nextGenerationAt?.getTime()

// The planned episodes that are being made right now. They're paid already, so nothing has to be kept for them.
// It goes by their date too: once an episode is saved, or its show gets a new time, the next one isn't paid yet.
export const paidEpisodes = {
  add: digest => paid.set(digest.id, dateOf(digest)),
  delete: digest => paid.delete(digest.id),
  has: digest => paid.has(digest.id) && paid.get(digest.id) === dateOf(digest)
}
