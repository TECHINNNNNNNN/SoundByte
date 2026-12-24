// Now and then the model answers without searching, and that news could be made up.
// So ask again until it has sources, and give up rather than use it.
export async function newsWithSources(ask, tries = 3) {
  for (let i = 0; i < tries; i++) {
    const news = await ask()
    if (news.sources.length > 0) return news
  }
  throw new Error('No sources for the news')
}
