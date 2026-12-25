import { splitNote } from '../splitNote/splitNote.js'

// The script as people should read it, without the acting notes and pauses meant for the voices
export function plainTranscript(script) {
  return script.split('\n').map(line => {
    const [, label, rest] = line.match(/^(\s*\**(?:HOST|GUEST)\**\s*:\s*\**\s*)(.*)$/i) ?? [null, '', line]
    const text = label ? splitNote(rest).text : rest
    return label + text.replace(/\s*<[a-z][a-z ]*>\s*/gi, ' ').trim()
  }).join('\n')
}
