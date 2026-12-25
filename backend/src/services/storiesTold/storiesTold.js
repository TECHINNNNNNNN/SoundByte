// The titles of the stories in a digest's last 10 episodes, so it doesn't tell the same one twice.
// storySearch asks for a "STORY: title" line above each story.
export async function storiesTold(db, digestId) {
  const episodes = await db.digestDelivery.findMany({
    where: { digestId },
    orderBy: { createdAt: 'desc' },
    take: 10,
    select: { searchResults: true }
  })
  return episodes.flatMap(({ searchResults }) =>
    [...(searchResults?.content ?? '').matchAll(/^[*#\s]*STORY:[*\s]*(.+?)[*\s]*$/gm)].map(([, title]) => title.slice(0, 150)))
}
