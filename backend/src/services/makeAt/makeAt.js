// Episodes are made half an hour before they're due. We make about 7 a minute, so 200 people can all want
// theirs at 9:00, and one that fails gets a second try before anyone notices.
export const HEAD_START = 30 * 60 * 1000

// The first moment a show's next episode may be made
export const makeAt = ({ nextGenerationAt, waitUntil }) =>
  new Date(Math.max(nextGenerationAt - HEAD_START, waitUntil ?? 0))
