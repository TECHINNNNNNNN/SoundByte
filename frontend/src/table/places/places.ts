/** A flat sheet of `w` by `h`, and where its corners lie in the photo: top left, top right, bottom right, bottom left. */
export interface Place {
  w: number
  h: number
  /** How big the writing on it is. */
  size: number
  at: [number, number, number, number, number, number, number, number]
}

// Where things lie in the two photos of the table. One unit is 2 pixels of the photo.
// What lies between the sides of `keep` is never cut off. Below `end` there's only empty marble.
export const PHOTOS = {
  wide: { w: 1344, h: 760, end: 736, keep: { left: 150, right: 1244, top: 64, bottom: 698 } },
  tall: { w: 760, h: 1344, end: 1344, keep: { left: 30, right: 730, top: 0, bottom: 1344 } },
}

export type SceneName = keyof typeof PHOTOS

export const BILLS: Place[] = [
  { w: 192, h: 263, size: 18.5, at: [220.3, 421.8, 401.1, 424.7, 387.8, 686.2, 185.3, 684.7] },
  { w: 183, h: 263, size: 18.5, at: [449, 422.6, 624.1, 424.8, 628, 686.3, 437.9, 685.5] },
  { w: 184, h: 262, size: 18.5, at: [676.1, 424.1, 851.4, 424.9, 877.3, 687, 684.4, 685.6] },
]

/** On a phone the bills lie in a row you swipe, so this one is counted from the corner of its own paper. */
export const BILL_IN_ROW: Place = { w: 448, h: 318, size: 31, at: [66, 40, 506, 40, 514, 358, 56, 358] }

export const ORDER_BOOK: Record<SceneName, Place> = {
  wide: { w: 234, h: 245, size: 18.5, at: [922.4, 421.8, 1144.6, 421.8, 1196.7, 666.6, 951.6, 666.6] },
  tall: { w: 442, h: 293, size: 33, at: [125, 990, 560, 990, 575, 1282, 124, 1282] },
}

/** The brown cover that sticks out from under the order book. */
export const COVER: Record<SceneName, Place> = {
  wide: { w: 205, h: 40, size: 23, at: [1185, 418, 1235, 622, 1196, 622, 1147, 418] },
  tall: { w: 321, h: 44, size: 29, at: [624, 960, 650, 1280, 606, 1280, 580, 960] },
}

/** The slip of paper under the telephone. */
export const SLIP: Record<SceneName, Place> = {
  wide: { w: 130, h: 138, size: 18.5, at: [438, 208, 562, 200, 587, 326, 450, 344] },
  tall: { w: 282, h: 92, size: 29, at: [116, 414, 396, 414, 402, 494, 115, 510] },
}
