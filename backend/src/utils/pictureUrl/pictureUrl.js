// An episode's picture lies next to its audio under the same name, so only the audio's link is saved
export const pictureUrl = audioUrl => audioUrl.replace(/\.\w+$/, '.jpg')
