const read = url => {
  try {
    const { host, pathname, searchParams } = new URL(url)
    searchParams.delete('utm_source') // OpenAI adds this to the addresses it gives
    return {
      host: host.replace(/^www\./, ''),
      path: pathname.replace(/\/$/, '').replaceAll('%28', '(').replaceAll('%29', ')'),
      query: searchParams.toString(),
      id: pathname.match(/[0-9a-f]{32}/)?.[0] // AP has a long and a short address for each story, with the same id
    }
  } catch {
    return null
  }
}

const isWhole = url => !/(\.\.\.|…)$/.test(url) // Sometimes the search gives us half an address: https://a.example/the-op...

// Remembers the pages that the search found, and finds one back by an address that's a bit different. The model often
// leaves something out or uses the longer form. `find` gives the address we know, so nothing can hide in the difference.
export function knownPages() {
  const pages = []
  return {
    add: urls => pages.push(...urls.filter(isWhole).map(url => ({ url, ...read(url) }))),
    find(url) {
      const asked = read(url)
      if (!asked) return undefined
      const there = pages.filter(({ host }) => host === asked.host)
      const samePath = there.filter(({ path }) => path === asked.path)
      const page = samePath.find(({ query }) => query === asked.query) ??
        samePath.find(({ query }) => !query || !asked.query) ?? // With two different ones, like ?id=1 and ?id=2, it's another page
        there.find(({ id }) => id && id === asked.id)
      return page?.url
    }
  }
}
