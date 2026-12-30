import { DeleteObjectsCommand } from '@aws-sdk/client-s3'
import { pictureUrl } from '../../utils/pictureUrl/pictureUrl.js'

const MOST_AT_ONCE = 1000 // S3 refuses more in one request

// Erases audio files, given the links we saved for them, and the picture next to each one.
// Chats and older episodes have no picture, and S3 doesn't mind when a file isn't there.
export async function deleteAudio(s3, bucket, urls) {
  const files = urls.flatMap(url => [url, pictureUrl(url)]).map(url => ({ Key: new URL(url).pathname.slice(1) }))

  for (let i = 0; i < files.length; i += MOST_AT_ONCE) {
    const { Errors: failed = [] } = await s3.send(new DeleteObjectsCommand({
      Bucket: bucket,
      Delete: { Objects: files.slice(i, i + MOST_AT_ONCE), Quiet: true }
    }))
    if (failed.length) throw new Error(`Couldn't erase ${failed.length} audio files: ${failed[0].Message}`)
  }
}
