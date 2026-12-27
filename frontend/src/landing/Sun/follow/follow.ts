// Where something is a moment later when it follows a target: 95% of the way in a third of a second.
export const follow = (from: number, to: number, milliseconds: number) =>
  to + (from - to) * Math.exp(-milliseconds / 111)
