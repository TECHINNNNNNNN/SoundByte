// Says how much to write for an episode, and for each turn in it. The voices speak about 166 English
// words or 725 Thai letters a minute, and scripts come out a little under what we ask for.
// Thai has no spaces between words, so it's counted in letters.
export function scriptLength(language, minutes) {
  if (language === 'thai') {
    const letters = minutes * 760
    return { total: `${letters} Thai letters`, turns: Math.round(letters / 190), eachTurn: '170 to 210 Thai letters' }
  }

  const words = minutes * 175
  return { total: `${words} words`, turns: Math.round(words / 45), eachTurn: '40 to 50 words' }
}
