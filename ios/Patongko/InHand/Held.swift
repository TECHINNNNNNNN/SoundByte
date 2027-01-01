import SwiftUI

// The paper someone picked up from the table, and where it lay on the screen
struct Held {
  enum Paper: Equatable { case show(Show.ID), order, teapot, account }
  enum More { case episodes(Episodes), change, talk(Talk.ID), name, delete, privacy }

  let paper: Paper
  let spot: CGRect? // Or nil when they came from somewhere else
  var more: More? // What they opened from that paper. It lies on top of it.
}

extension Held {
  // Someone can put a paper away while it's still busy. These say if it's still the one they have.
  func isChanging(_ show: Show.ID) -> Bool {
    if case .change = more { paper == .show(show) } else { false }
  }

  func isTalk(_ id: Talk.ID) -> Bool {
    if case .talk(id) = more { true } else { false }
  }

  var isName: Bool {
    if case .name = more { true } else { false }
  }
}

extension Binding<Held?> {
  func turnBack() {
    withAnimation(.easeOut(duration: 0.2)) { wrappedValue?.more = nil }
  }

  func putBack() {
    withAnimation(.easeOut(duration: 0.2)) { wrappedValue = nil }
  }
}
