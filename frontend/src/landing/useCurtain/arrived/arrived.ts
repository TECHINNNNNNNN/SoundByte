type Picture = Pick<HTMLImageElement, 'decode'>

// Waits until every picture is loaded and ready to draw, also the ones that join while it waits.
export async function arrived(findPictures: () => Picture[]) {
  const seen = new Set<Picture>()

  for (;;) {
    const coming = findPictures().filter((picture) => !seen.has(picture))
    if (coming.length === 0) return

    // a broken picture counts as arrived, or it would hold up all the others
    await Promise.allSettled(coming.map((picture) => picture.decode()))
    coming.forEach((picture) => seen.add(picture))
  }
}
