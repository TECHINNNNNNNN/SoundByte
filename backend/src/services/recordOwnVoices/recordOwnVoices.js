import { speakLines } from '../speakLines/speakLines.js'
import { cutAtPauses } from '../../utils/cutAtPauses/cutAtPauses.js'
import { tidySound } from '../../utils/tidySound/tidySound.js'
import { joinLines } from '../../utils/joinLines/joinLines.js'
import { encodeMp3 } from '../../utils/encodeMp3/encodeMp3.js'

const MOST_LETTERS = 900 // A voice starts to change when it reads much more than this in one go
const LOUDNESS = -16
const QUIET = -18.5

// Splits one person's lines into groups that are short enough to record in one go
function intoGroups(turns) {
  const groups = []
  let letters = Infinity
  for (const turn of turns) {
    if (letters + turn.text.length > MOST_LETTERS) {
      groups.push([])
      letters = 0
    }
    groups.at(-1).push(turn)
    letters += turn.text.length
  }
  return groups
}

// Records a group and cuts it into lines. If they can't be told apart, it tries again with half as many.
async function recordGroup(voice, group, speak) {
  const sound = await speak(voice, group)
  if (group.length === 1) return [sound]

  try {
    return cutAtPauses(sound, group)
  } catch (error) {
    console.error(`${error.message}, so recording ${group.length} lines in two halves`)
    const half = Math.ceil(group.length / 2)
    return [
      ...await recordGroup(voice, group.slice(0, half), speak),
      ...await recordGroup(voice, group.slice(half), speak)
    ]
  }
}

/**
 * Records a conversation with voices we designed ourselves, and returns it as an MP3.
 * One recording can't have two of those: some of the woman's lines came out much lower, close
 * to the man's. So everyone is recorded alone, and the lines are cut apart and put in order here.
 */
export async function recordOwnVoices(turns, speakers, speak = speakLines) {
  if (turns.length === 0) throw new Error('No speaker turns found in the script')

  const sounds = new Map()
  for (const { name, voice } of speakers) {
    for (const group of intoGroups(turns.filter(({ speaker }) => speaker === name))) {
      const parts = await recordGroup(voice, group, speak)
      group.forEach((turn, i) => sounds.set(turn, tidySound(parts[i], /quiet/.test(turn.style) ? QUIET : LOUDNESS)))
    }
  }

  return encodeMp3(joinLines(turns.map(turn => ({ speaker: turn.speaker, sound: sounds.get(turn) }))))
}
