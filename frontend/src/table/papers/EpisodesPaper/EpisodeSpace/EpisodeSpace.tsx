import { PER_PAGE } from '../perPage'

// Keeps the space the list will take, so the paper has its size before the episodes are there
export default function EpisodeSpace({ count }: { count: number }) {
  const lines = Math.min(count, PER_PAGE)
  return <div style={{ height: `calc(${lines} * (1.3em + 15px) + 0.4em)` }} />
}
