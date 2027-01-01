import CoreGraphics

// The paper someone picked up from the table, and where it lay on the screen
struct Held {
  enum Paper: Equatable { case show(Show.ID), order }
  enum More { case episodes(Episodes), change }

  let paper: Paper
  let spot: CGRect? // Or nil when they came from somewhere else
  var more: More? // What they opened from a show's paper. It lies on top of it.
}
