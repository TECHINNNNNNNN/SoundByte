import { HEAD_START } from '../makeAt/makeAt.js'

// Whether this same episode was tried before. An older waitUntil is left over from an earlier one.
export const isRetry = ({ nextGenerationAt, waitUntil }) =>
  waitUntil !== null && waitUntil > nextGenerationAt - HEAD_START
