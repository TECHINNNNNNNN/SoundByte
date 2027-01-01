import SwiftUI

// A button on a paper: a small drawing with a word under it. Four fit next to each other.
struct Tool: View {
  let drawing: Drawing
  let name: String
  let action: () -> Void

  @Environment(\.em) private var em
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
  }
}
