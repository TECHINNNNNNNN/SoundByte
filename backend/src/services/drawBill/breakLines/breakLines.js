const widthOf = things => things.reduce((sum, { width }) => sum + width, 0)

// A word that's wider than a whole line, in pieces that fit
function pieces(word, width) {
  const rest = [...word.letters]
  const out = []
  while (rest.length) {
    const letters = [rest.shift()]
    while (rest.length && widthOf(letters) + rest[0].width <= width) letters.push(rest.shift())
    out.push({ ...word, letters, width: widthOf(letters) })
  }
  return out
}

// Breaks measured words into lines of this width. Whatever has no letters is a space.
// When there are more lines than `most`, the last one ends in dots.
export function breakLines(parts, width, most, dots) {
  const lines = [[]]
  for (const part of parts.flatMap(part => part.letters ? pieces(part, width) : part)) {
    const line = lines.at(-1)
    if (!part.letters) {
      if (line.length) line.push(part)
    } else if (!line.length || widthOf(line) + part.width <= width) {
      line.push(part)
    } else {
      lines.push([part])
    }
  }
  if (lines.length <= most) return lines

  const last = lines[most - 1]
  while (last.length > 1 && (!last.at(-1).letters || widthOf(last) + dots.width > width)) last.pop()

  const word = last.pop()
  const letters = [...word.letters]
  while (letters.length > 1 && widthOf(last) + widthOf(letters) + dots.width > width) letters.pop()
  last.push({ ...word, letters: [...letters, dots], width: widthOf(letters) + dots.width })
  return lines.slice(0, most)
}
