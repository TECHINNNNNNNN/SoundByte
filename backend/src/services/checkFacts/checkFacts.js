import { splitNote } from '../../utils/splitNote/splitNote.js'

const question = (news, lines) => `NEWS
${news}

SCRIPT, numbered
${lines.map(({ label, text }, i) => `${i + 1}. ${label}${text}`).join('\n')}

Go through the script number by number. For each number, list every claim it makes about the story or the real world: who, what, when, how many, why, what somebody said, thought, felt or expected.
Not claims: jokes nobody could take for a fact, comparisons, everyday life, questions, sayings, and what they say about themselves or each other.

For each claim give:
- "claim": the words from the script
- "proof": the words from the news that say it, copied exactly, 4 to 25 words in a row. Leave it empty if the news doesn't say it
- "verdict": "same" if the news says just that, "stronger" if the script goes further than the news (a rumour told as a fact, a plan told as done, one person told as many, "no clear difference" told as "the same"), "missing" if the news doesn't say it

If any claim in a number is "stronger" or "missing", also give "instead": the whole text of that number again, in the same language and voice and about the same length, with only that part changed so it's true to the news. Keep it as loose and spoken as the lines around it. If cutting the untrue words is enough, just cut them. Leave the speaker's name out, and keep marks like <short pause>.

Answer with a JSON array with one item for each number that makes a claim: {"n": number, "claims": [{"claim", "proof", "verdict"}], "instead": text or ""}.`

// Checks a script against the news it was made from, and changes only the lines that say more
// than the news does. `ask` sends a question to the model and returns its answer.
export async function checkFacts(news, script, ask) {
  const lines = script.split('\n').filter(line => line.trim()).map(line => {
    const [, label, rest] = line.trim().match(/^((?:HOST|GUEST): ?)(.*)$/) ?? [null, '', line.trim()]
    return { label, ...splitNote(rest) }
  })

  const answer = JSON.parse(await ask(question(news, lines)))
  if (!Array.isArray(answer)) throw new Error("the fact check didn't return a list")

  for (const { n, claims, instead } of answer) {
    const wrong = claims?.some(({ verdict }) => verdict !== 'same')
    const { text } = splitNote(typeof instead === 'string' ? instead.replace(/^(HOST|GUEST): ?/, '') : '')
    if (lines[n - 1] && wrong && text) lines[n - 1].text = text
  }

  return lines.map(({ label, note, text }) => label + (note && `(${note}) `) + text).join('\n')
}
