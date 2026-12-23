// How much of an episode's cost was already set aside when the digest was created.
// Episodes made with the Generate Now button are extra, so none of theirs was.
export function paidFromReserved(cost, reserved, onSchedule) {
  return onSchedule ? Math.min(cost, reserved) : 0
}
