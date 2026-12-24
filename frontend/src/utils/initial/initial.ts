// The first letter of a name, for the round picture. An emoji can be several characters
// long, so this cuts where a person would.
export function initial(name: string): string {
  const [first] = new Intl.Segmenter().segment(name.trim())
  return first?.segment.toUpperCase() ?? ''
}
