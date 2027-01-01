import SwiftUI

// A small box drawn with a pen, and the word next to it
struct TickBox: View {
  static let height: CGFloat = 42

  let name: String
  let isTicked: Bool
  let tick: () -> Void

  var body: some View {
    Button(action: tick) {
      HStack(spacing: 7) {
        ZStack {
          Drawing.box.drawn(with: .blue, width: 1.6)
          Drawing.tick
            .trim(to: isTicked ? 1 : 0)
            .drawn(with: .blue, width: 2.6)
            .animation(isTicked ? .easeOut(duration: 0.16) : nil, value: isTicked)
        }
        .frame(width: 20, height: 20)
        Hand(name, .pencil, size: 0.92)
      }
      .frame(height: Self.height)
    }
    .buttonStyle(Pressed())
    .accessibilityAddTraits(isTicked ? .isSelected : [])
  }
}
