import { ink } from '../../../../Hand/ink/ink.ts'

const UNFINISHED = /(\*\*.*|\[[^\]]*(\](\([^)]*)?)?)$/

// What you can already read of a text that's still being written: no half words, and no half **bold** or [link](https://...
export function soFar(text: string) {
  const whole = text.replace(UNFINISHED, '')
  const lastWord = ink(whole).at(-1)
  if (!lastWord || lastWord === ' ') return whole
  return whole.slice(0, -lastWord.letters.map(({ sign }) => sign).join('').length)
}
