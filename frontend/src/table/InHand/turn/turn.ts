export interface Sheet<Content> {
  path: string
  content: Content
  /** Picked up from the table, so not laid over another one. */
  isFirst: boolean
  /** You've let go of it. It stays until it has faded away. */
  isLeaving: boolean
}

// What happens to the sheets in your hand when you go to another address, or to the bare table (`next` is null).
// The last one lies on top.
export function turn<Content>(
  sheets: Sheet<Content>[],
  next: { path: string; content: Content } | null,
): Sheet<Content>[] {
  const others = sheets.filter(({ path }) => path !== next?.path).map((sheet) => ({ ...sheet, isLeaving: true }))
  if (!next) return others
  return [...others, { ...next, isFirst: sheets.every(({ isLeaving }) => isLeaving), isLeaving: false }]
}
