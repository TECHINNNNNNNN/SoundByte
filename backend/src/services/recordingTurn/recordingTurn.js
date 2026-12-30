const recording = new Set()

// One recording at a time per person: "Make one now", or a clip in the chat. Google only records 10 a minute for
// all of us together. Gives back a function to call when it's done, or null if they're still busy with another one.
export function recordingTurn(userId) {
  if (recording.has(userId)) return null
  recording.add(userId)
  return () => recording.delete(userId)
}
