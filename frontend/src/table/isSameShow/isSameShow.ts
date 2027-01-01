import type { ShowChoices } from '../../services/digest.service'

type Names = Partial<Pick<ShowChoices, 'title' | 'searchQuery'>>

// A correction changes the name or what it's about. When both are different, like "and one about chess", it's another show.
export const isSameShow = (one: Names, other: Names) =>
  one.title === other.title || one.searchQuery === other.searchQuery
