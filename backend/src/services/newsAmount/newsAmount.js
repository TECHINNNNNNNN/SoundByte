const WORDS_PER_MINUTE = 120

// How much news to ask for. Longer episodes need more, or the hosts run out of things to say.
export function newsAmount(minutes) {
  if (minutes <= 2) {
    return `Write 200 to 400 words, for audio narration.
Include key facts and important details. If there isn't enough real news, write less.`
  }

  return `Write about ${minutes * WORDS_PER_MINUTE} words, for audio narration. Cover as many separate stories as you need to get there, and give each one its key facts, background and why it matters.
Only write what your sources say. If there isn't enough real news, write less.`
}
