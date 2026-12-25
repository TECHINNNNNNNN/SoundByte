import { splitNote } from '../../utils/splitNote/splitNote.js'

const NAME = /^\**(?:HOST|GUEST)\**: ?\**\s*/ // News scripts sometimes come with **HOST:** in bold

const question = (news, lines) => `NEWS
${news}

SCRIPT, numbered
${lines.map(({ label, text }, i) => `${i + 1}. ${label}${text}`).join('\n')}

You are a strict fact checker. Go through the script number by number. For each number that says anything about the story or the real world, give:
- "news": the words from the news it was made from, copied exactly, or empty if there are none
- "extra": a list of everything in that number that those words don't say, each in the script's own words. Read to the last word, because the small additions at the end of a sentence are the ones most often made up. Look for an added fact, name, amount, reason or opinion, how somebody or something is doing, an estimate told as exact, "more" told as "many times more", a rumour told as a fact, a plan told as done, one person told as many, silence told as agreement, two facts told as cause and effect, and somebody's words made ruder than they were. Also add words that are spelled wrong. Empty if there is nothing
- "instead": only if "extra" has something in it, the whole text of that number again, in the same language and voice and about the same length, with only those parts changed so it's true to the news. Keep it as loose and spoken as the lines around it. If cutting the untrue words is enough, just cut them. Leave the speaker's name out, and keep marks like <short pause>

Never extra: jokes nobody could take for a fact, comparisons, everyday life, questions, sayings, and what they say about themselves or each other.

Answer with a JSON array with one item for each of those numbers: {"n": number, "news": text, "extra": [text], "instead": text}.`

// Checks a script against the news it was made from, and changes only the lines that say more
// than the news does. `ask` sends a question to the model and returns its answer.
export async function checkFacts(news, script, ask) {
  const lines = script.split('\n').filter(line => line.trim()).map(line => {
    const [label] = line.trim().match(NAME) ?? ['']
    return { label, ...splitNote(line.trim().slice(label.length)) }
  })

  // Now and then the model puts ``` around the list, even when it's asked for plain JSON
  const answer = JSON.parse((await ask(question(news, lines))).replace(/```(json)?/g, ''))
  if (!Array.isArray(answer)) throw new Error("the fact check didn't return a list")

  for (const { n, extra, instead } of answer) {
    const { text } = splitNote(typeof instead === 'string' ? instead.replace(NAME, '') : '')
    if (lines[n - 1] && extra?.length > 0 && text) lines[n - 1].text = text
  }

  return lines.map(({ label, note, text }) => label + (note && `(${note}) `) + text).join('\n')
}
