// What the chat costs, in the same tokens as episodes. A 5-minute episode is 8,000 and costs us about 13.5 cents,
// so a cent is about 600 tokens. A web search costs us 1 cent and a clip about 4 (prices of January 2027).
const EVERY_ANSWER = 50
const SEARCH = 600
const CLIP = 2500

export const MOST_SEARCHES = 2 // Per answer

const words = text => Math.ceil(text.length / 4)

export const priceOf = ({ question, answer, searches, hasClip }) =>
  EVERY_ANSWER + words(question) + words(answer) + searches * SEARCH + (hasClip ? CLIP : 0)

// What people pay before we start: the searches it may do, or the clip, and some words
export const priceUpFront = wantsPodcast => (wantsPodcast ? CLIP : MOST_SEARCHES * SEARCH) + 500
