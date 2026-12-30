interface Word {
  text: string
  isOld?: boolean
}

const wordsOf = (line: string) => line.match(/[^\s,]+|,/g) ?? []

// Puts a line next to how it was, the way you'd correct it with a pen: only the words that changed are crossed out,
// and the new ones come right after them. A comma is a word of its own, so it can be added without touching the rest.
// Every word keeps its key when others come or go, so on the paper only the new ones fade in.
export function crossOut(was: string, now: string): (Word & { key: string })[] {
  const [before, after] = [wordsOf(was), wordsOf(now)]

  // How many words the rest of both lines have in common, from every place in them
  const same = Array.from({ length: before.length + 1 }, () => new Array<number>(after.length + 1).fill(0))
  for (let i = before.length - 1; i >= 0; i--) {
    for (let n = after.length - 1; n >= 0; n--) {
      same[i][n] = before[i] === after[n] ? same[i + 1][n + 1] + 1 : Math.max(same[i + 1][n], same[i][n + 1])
    }
  }

  const line: Word[] = []
  let [i, n] = [0, 0]
  while (i < before.length || n < after.length) {
    if (i < before.length && n < after.length && before[i] === after[n]) {
      line.push({ text: after[n] })
      i++
      n++
    } else if (n === after.length || (i < before.length && same[i + 1][n] >= same[i][n + 1])) {
      line.push({ text: before[i++], isOld: true })
    } else {
      line.push({ text: after[n++] })
    }
  }

  const seen: Record<string, number> = {}
  return line
    .filter(({ text, isOld }) => !(isOld && text === ','))
    .map((word) => {
      const name = word.isOld ? `old ${word.text}` : word.text
      seen[name] = (seen[name] ?? 0) + 1
      return { ...word, key: `${name} ${seen[name]}` }
    })
}
