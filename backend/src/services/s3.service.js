// S3 Upload Service - AWS S3
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3'
import dotenv from 'dotenv'
import { deleteAudio } from './deleteAudio/deleteAudio.js'
import { eraseEpisodes } from './eraseEpisodes/eraseEpisodes.js'
import { pictureUrl } from '../utils/pictureUrl/pictureUrl.js'

dotenv.config()

const s3Client = new S3Client({
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
  }
})

export const removeAudio = urls => deleteAudio(s3Client, process.env.S3_BUCKET_NAME, urls)

/**
 * Upload audio to S3 and return URL
 * @param {Buffer} audioBuffer - Audio data
 * @param {string} messageId - Message ID
 * @param {string} format - Audio format ('wav' or 'mp3'), defaults to 'wav'
 */
export const uploadAudio = async (audioBuffer, messageId, format = 'wav') => {
  try {
    const extension = format === 'mp3' ? 'mp3' : 'wav'
    const contentType = format === 'mp3' ? 'audio/mpeg' : 'audio/wav'
    const key = `audio/${messageId}.${extension}`

    console.log(`📤 Uploading ${extension.toUpperCase()} to S3:`, key)

    const command = new PutObjectCommand({
      Bucket: process.env.S3_BUCKET_NAME,
      Key: key,
      Body: audioBuffer,
      ContentType: contentType,
      CacheControl: 'max-age=31536000' // Cache for 1 year
    })

    await s3Client.send(command)

    // Return public URL
    const url = `https://${process.env.S3_BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${key}`

    return {
      url,
      key,
      size: audioBuffer.length
    }

  } catch (error) {
    console.error('S3 upload error:', error)
    throw new Error(`Failed to upload audio: ${error.message}`)
  }
}

// Puts an episode's picture next to its audio, and returns the link
export async function uploadPicture(picture, audioUrl) {
  const url = pictureUrl(audioUrl)
  await s3Client.send(new PutObjectCommand({
    Bucket: process.env.S3_BUCKET_NAME,
    Key: new URL(url).pathname.slice(1),
    Body: picture,
    ContentType: 'image/jpeg',
    CacheControl: 'max-age=3600' // Only an hour, because throwing the episode away changes it
  }))
  return url
}

export const removeEpisodes = episodes => eraseEpisodes({ remove: removeAudio, upload: uploadPicture }, episodes)
