import { DeleteObjectsCommand } from '@aws-sdk/client-s3'

const MOST_AT_ONCE = 1000 // S3 refuses more in one request

// Erases audio files, given the links we saved for them. A file that's already gone is fine.
export async function deleteAudio(s3, bucket, urls) {
  const files = urls.map(url => ({ Key: new URL(url).pathname.slice(1) }))

  for (let i = 0; i < files.length; i += MOST_AT_ONCE) {
    const { Errors: failed = [] } = await s3.send(new DeleteObjectsCommand({
      Bucket: bucket,
      Delete: { Objects: files.slice(i, i + MOST_AT_ONCE), Quiet: true }
    }))
    if (failed.length) throw new Error(`Couldn't erase ${failed.length} audio files: ${failed[0].Message}`)
  }
}
