import test from 'node:test'
import assert from 'node:assert/strict'
import { deleteAudio } from './deleteAudio.js'

const link = name => `https://bucket.s3.region.amazonaws.com/audio/${name}.wav`

function storage(reply = {}) {
  const requests = []
  return { requests, s3: { send: async ({ input }) => { requests.push(input); return reply } } }
}

test('erases the files behind the links, and their pictures', async () => {
  const { requests, s3 } = storage()
  await deleteAudio(s3, 'bucket', [link('one'), link('two')])
  assert.equal(requests.length, 1)
  assert.equal(requests[0].Bucket, 'bucket')
  assert.deepEqual(requests[0].Delete.Objects, [
    { Key: 'audio/one.wav' }, { Key: 'audio/one.jpg' },
    { Key: 'audio/two.wav' }, { Key: 'audio/two.jpg' }
  ])
})

test('asks for 1,000 at a time', async () => {
  const { requests, s3 } = storage()
  await deleteAudio(s3, 'bucket', Array.from({ length: 1001 }, (_, i) => link(i)))
  assert.deepEqual(requests.map(r => r.Delete.Objects.length), [1000, 1000, 2])
})

test('asks for nothing when there are no files', async () => {
  const { requests, s3 } = storage()
  await deleteAudio(s3, 'bucket', [])
  assert.equal(requests.length, 0)
})

test('fails loudly when a file is still there', async () => {
  const { s3 } = storage({ Errors: [{ Key: 'audio/one.wav', Message: 'Access Denied' }] })
  await assert.rejects(deleteAudio(s3, 'bucket', [link('one')]), /Access Denied/)
})
