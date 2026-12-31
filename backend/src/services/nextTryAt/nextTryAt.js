// When an episode comes that failed and is late now: at its next try. Null if it can still come on time.
export const nextTryAt = ({ nextGenerationAt, waitUntil }) =>
  waitUntil && waitUntil > nextGenerationAt ? waitUntil : null
