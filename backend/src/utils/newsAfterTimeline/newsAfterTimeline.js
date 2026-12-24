// The news step writes a timeline first, to sort past events from planned ones. Nobody
// should hear that part, so keep only what comes after the "NEWS" line.
export function newsAfterTimeline(text) {
  const parts = text.split(/^\W*NEWS\W*$/m)
  return (parts.length > 1 ? parts.slice(1).join('') : text).trim()
}
