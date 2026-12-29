// Reads a reply that stays open and comes in pieces. Each line of it is one small message in JSON.
// The network cuts wherever it likes, so half a line waits for the rest.
export async function* readLines<Message>(body: ReadableStream<Uint8Array>): AsyncGenerator<Message> {
  const reader = body.getReader()
  const decoder = new TextDecoder()
  let half = ''
  while (true) {
    const { value, done } = await reader.read()
    if (done) return
    const lines = (half + decoder.decode(value, { stream: true })).split('\n')
    half = lines.pop()!
    for (const line of lines) yield JSON.parse(line)
  }
}
