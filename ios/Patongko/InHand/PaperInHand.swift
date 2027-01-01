import SwiftUI

// A paper in your hand. It comes up from its spot on the table, or fades in when it has none.
struct PaperInHand<Writing: View>: View {
  let spot: CGRect? // On the screen
  var isOnTop = true
  let putBack: () -> Void
  @ViewBuilder let writing: Writing

  @Environment(\.accessibilityReduceMotion) private var reduceMotion
  @State private var hasComeUp = false

  private let margin: CGFloat = 10
  private let padding = EdgeInsets(top: 34, leading: 24, bottom: 20, trailing: 24)

  var body: some View {
    let rises = spot != nil && !reduceMotion

    GeometryReader { screen in
      let width = screen.size.width - 2 * margin

      writing
        .environment(\.em, min(21, screen.size.width * 0.054))
        .environment(\.sheetWidth, width - padding.leading - padding.trailing)
        .padding(padding)
        .frame(width: width, alignment: .topLeading)
        .background { Image(.paper).resizable().accessibilityHidden(true) }
        .overlay(alignment: .topTrailing) { Cross(action: putBack) }
        .modifier(ComesUp(spot: rises ? spot : nil, hasComeUp: hasComeUp))
        .opacity(rises || hasComeUp ? 1 : 0)
        .accessibilityElement(children: .contain)
        // Everything else doesn't exist for VoiceOver. Don't use accessibilityHidden for that: its "false" brings back
        // all the pictures that are hidden inside.
        .accessibilityAddTraits(isOnTop ? .isModal : [])
        .accessibilityAction(.escape, putBack)
        .frame(maxHeight: screen.size.height - 2 * margin)
        .frame(width: screen.size.width, height: screen.size.height)
    }
    .onAppear {
      // Quick out of your fingers, slow to come to rest
      let rising = Animation.timingCurve(0.32, 0.72, 0, 1, duration: 0.6)
      // Waits a moment, or building the paper would swallow the first half of the fade
      let fading = Animation.easeOut(duration: 0.2).delay(0.05)
      withAnimation(rises ? rising : fading) { hasComeUp = true }
    }
  }
}

// Starts as big as the paper on the table, right on top of it. What's longer than that one unfolds on the way.
private struct ComesUp: ViewModifier {
  let spot: CGRect?
  let hasComeUp: Bool

  func body(content: Content) -> some View {
    let from = hasComeUp ? nil : spot

    content
      .mask { TornEdge().visualEffect { [from] edge, paper in edge.unfolded(from: from, paper.size) } }
      .background {
        TornEdge()
          .fill(Color(hex: 0xD9CCBF))
          .shadow(color: Color(hex: 0x140A04).opacity(0.35), radius: 2.5, y: 2)
          .shadow(color: Color(hex: 0x140A04).opacity(0.5), radius: 25, y: 22)
          .visualEffect { [from] edge, paper in edge.unfolded(from: from, paper.size) }
      }
      .visualEffect { [from] view, paper in
        let inHand = paper.frame(in: .global)
        return view
          .scaleEffect(from.map { $0.width / inHand.width } ?? 1, anchor: .top)
          .offset(x: from.map { $0.midX - inHand.midX } ?? 0, y: from.map { $0.minY - inHand.minY } ?? 0)
      }
  }
}

extension VisualEffect {
  // Only as much of the paper as there is on the table
  fileprivate nonisolated func unfolded(from spot: CGRect?, _ paper: CGSize) -> some VisualEffect {
    let shown = spot.map { min(1, $0.height / $0.width * paper.width / paper.height) } ?? 1
    return scaleEffect(x: 1, y: shown, anchor: .top)
  }
}

private struct Cross: View {
  let action: () -> Void

  var body: some View {
    Button(action: action) {
      Drawing.cross
        .drawn(with: .blue, width: 2.1)
        .frame(width: 25, height: 25)
        .frame(width: 44, height: 44) // A finger needs more room than an eye
    }
    .buttonStyle(Pressed())
    .accessibilityLabel("Put it away")
    .padding(EdgeInsets(top: 16, leading: 0, bottom: 0, trailing: 10))
  }
}
