// Takes the acting note off the front of a line: "(slow and quiet) Fine." gives the note
// "slow and quiet" and the text "Fine.". The voices would read the note out loud otherwise.
export function splitNote(line) {
  const [, note, text] = line.match(/^\s*\(([^()]{1,80})\)\s*(.+)$/s) ?? [null, '', line]
  return { note: note.trim(), text: text.trim() }
}
