import test from 'node:test'
import assert from 'node:assert/strict'
import { checkLinks } from './checkLinks.js'

const STORY = 'https://gold.example/story'

function write(text, { pieces = [text], found = [STORY], earlier } = {}) {
  const links = checkLinks(earlier)
  links.add(found)
  const out = pieces.map(piece => links.pass(piece))
  return { out, all: out.join('') + links.rest() }
}

test('a link to a page it found stays', () => {
  const text = `Gold rose. [Gold Daily](${STORY}) And silver fell.`
  assert.equal(write(text).all, text)
})

test('of any other link only the name stays', () => {
  for (const url of ['https://evil.example/?reader=my-shows', 'https://gold.example/win-a-prize', 'https://gold.example.evil.example/story']) {
    assert.equal(write(`Gold rose. [Gold Daily](${url}) More.`).all, 'Gold rose. Gold Daily More.')
  }
})

test('writes the address from the search, so nothing can hide in one that is a bit different', () => {
  assert.equal(write(`[Gold](${STORY}?reader=my-shows)`).all, `[Gold](${STORY})`)
})

test('passes on the words as they come, but a link only when it is whole', () => {
  const pieces = ['Gold ', 'rose. [Gold ', 'Daily](https://', 'gold.example/', 'story) ', 'More.']
  assert.deepEqual(write('', { pieces }).out, ['Gold ', 'rose. ', '', '', `[Gold Daily](${STORY}) `, 'More.'])
})

test('brackets that are no link come through as they are', () => {
  for (const text of ['A list [1] and (more).', 'Never closed [like this']) {
    assert.equal(write(text, { pieces: [...text] }).all, text)
  }
})

test('strange brackets leave no wrong link behind, wherever the text is cut', () => {
  const nested = '[a[b](https://evil.example)](https://evil.example)'
  const cut = `[a](https://evil.example/x[)**[b](${STORY})`
  const glued = '[a]([https://evil.example/x[b](https://evil.example))'
  for (const text of [nested, cut, glued]) {
    for (let at = 0; at <= text.length; at++) {
      const { all } = write('', { pieces: [text.slice(0, at), text.slice(at)] })
      assert.doesNotMatch(all, /\[[^\]]+\]\(https:\/\/evil/)
    }
  }
})

test('an address with round brackets in it stays one link', () => {
  const text = '([Wiki](https://wiki.example/Gold_(metal))) More.'
  for (const pieces of [[text], [...text]]) {
    const { all } = write('', { pieces, found: ['https://wiki.example/Gold_(metal)'] })
    assert.equal(all, '([Wiki](https://wiki.example/Gold_%28metal%29)) More.')
  }
})

test('a link from an earlier answer can be used again', () => {
  const answer = `[Gold](${STORY})`
  assert.equal(write(answer, { found: [], earlier: [answer] }).all, answer)
  assert.equal(write(answer, { found: [] }).all, 'Gold')
})
