const MOST = 90 // About what fits on the bill. More than that isn't one line anymore.

const rules = language => `You get the script of a short audio episode. Write the one line that goes under the show's name on a handwritten bill, so the person it was made for wants to press play.

- One line in natural spoken ${language}, at most 50 letters. Shorter is better.
- Say what the story is really about: name the person, team, animal or thing, and the strangest true part of it.
- Only use what the script says. You can leave things out, but never make anything up.
- Don't give away how it ends or the biggest surprise. Leave one thing people want to know.
- It should sound like a friend telling you, not a headline or an advert. No exclamation mark, no emoji, no quotes, no "you won't believe".

Write only the line.`

// Writes the line that makes people want to listen. `ask` sends the rules and the script to
// the model and returns its answer. Null when that didn't work, because an episode without
// a hook is still a good episode.
export async function writeHook(script, language, ask) {
  try {
    const answer = await ask(rules(language === 'thai' ? 'Thai' : 'English'), script)
    const line = answer.replace(/\s+/g, ' ').trim().replace(/^["“*]+|["”*]+$/g, '')
    if (!line || line.length > MOST) throw new Error(`"${line.slice(0, MOST)}" isn't one short line`)
    return line
  } catch (error) {
    console.error('No hook for this episode:', error.message)
    return null
  }
}
