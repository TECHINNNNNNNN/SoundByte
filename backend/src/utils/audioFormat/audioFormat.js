// Tells what kind of audio file this is from its first bytes, so we never save a WAV as an MP3
export function audioFormat(file) {
  if (file.toString('latin1', 0, 4) === 'RIFF') return 'wav'

  const hasTag = file.toString('latin1', 0, 3) === 'ID3'
  const startsWithSound = file[0] === 0xff && (file[1] & 0xe0) === 0xe0
  if (hasTag || startsWithSound) return 'mp3'

  throw new Error("The audio isn't an MP3 or a WAV file")
}
