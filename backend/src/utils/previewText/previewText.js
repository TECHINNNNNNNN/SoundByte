const MOST_LETTERS = 150

// The first thing somebody says in an episode, for the email. Thai puts vowels and tone marks
// on top of a letter, so it's cut between whole letters.
export function previewText(transcript) {
  const [, spoken = ''] = transcript.match(/^[ \t]*\**(?:HOST|GUEST)\**[ \t]*:[ \t]*\**[ \t]*(.+)$/im) ?? []
  const letters = [...new Intl.Segmenter('th').segment(spoken.trim())].map(({ segment }) => segment)
  return letters.length > MOST_LETTERS ? letters.slice(0, MOST_LETTERS).join('').trimEnd() + '...' : letters.join('')
}
