import test from 'node:test'
import assert from 'node:assert/strict'
import { plainTranscript } from './plainTranscript.js'

test('takes out notes and pauses', () => {
  assert.equal(
    plainTranscript('HOST: (slow, quiet and flat) จ่ายเต็มราคา <long pause> เพื่อไปเข้าเวร\nGUEST: <sigh> อ้าว'),
    'HOST: จ่ายเต็มราคา เพื่อไปเข้าเวร\nGUEST: อ้าว'
  )
})

test("doesn't touch a script without any", () => {
  const script = 'Two experts in a studio (it is late).\n\nHOST: Rates fell to 3 < 4 percent.\n**GUEST:** Right (mostly).'
  assert.equal(plainTranscript(script), script)
})
