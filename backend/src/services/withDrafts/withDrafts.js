// Turns saved messages into what the model reads. What it wrote down becomes the tool call it once was, so when they
// say "make it 10 minutes" it knows what's on the paper.
export const withDrafts = (messages, shows) => messages.flatMap(({ id, role, content, metadata }) => {
  if (!metadata?.draft) return [{ role, content }]

  const { showId, ...fields } = metadata.draft
  const number = shows.findIndex(show => show.id === showId) + 1 // The numbers change when a show comes or goes
  if (showId && !number) return [{ role, content: '(A change to a show that is gone now.)' }]

  const call = { toolCallId: `draft_${id}`, toolName: showId ? 'changeShow' : 'draftShow' }
  const input = showId ? { show: number, ...fields } : fields
  const value = "It's on their paper. Only they can save it, and then you see it on their table."
  return [
    { role: 'assistant', content: [{ type: 'tool-call', ...call, input }] },
    { role: 'tool', content: [{ type: 'tool-result', ...call, output: { type: 'text', value } }] }
  ]
})
