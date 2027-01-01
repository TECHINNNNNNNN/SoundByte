import SwiftUI

// A button on a paper: a small drawing with a word under it. Four fit next to each other.
struct Tool: View {
  let drawing: Drawing
  let name: String
  let action: () -> Void

  @Environment(\.isEnabled) private var isEnabled
  @Environment(\.sheetWidth) private var sheetWidth

  var body: some View {
    Button(action: action) {
      VStack(spacing: 8) {
        drawing
          .drawn(with: .blue, width: 2.6)
          .frame(width: 31, height: 31)
        Hand(name, .blue, size: 0.88, lineHeight: 1.14)
          .multilineTextAlignment(.center)
      }
      .padding(.vertical, 8)
      .frame(width: sheetWidth / 4)
    }
    .buttonStyle(Pressed())
    .opacity(isEnabled ? 1 : 0.4)
    // Only when it takes a while, or it would flicker
    .animation(.easeOut(duration: 0.2).delay(isEnabled ? 0 : 0.3), value: isEnabled)
  }
}
