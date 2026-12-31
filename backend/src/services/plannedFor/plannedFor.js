// Which planned episode of a show we mean, as text for Redis. Once an episode is saved, or its show gets a new
// time, this changes, so whatever we noted about the old one doesn't count for the next one.
export const plannedFor = ({ nextGenerationAt }) => nextGenerationAt?.toISOString() ?? 'right away'
