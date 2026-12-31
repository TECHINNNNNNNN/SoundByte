import SwiftUI

// The card in the middle of the dial, with what the telephone does when you press it. One word on a line.
struct Dial: View {
  @Environment(\.pixel) private var pixel
  let words: [String]

  private var writing: CGFloat { words.count > 1 ? 42 : 48 }
  private let ink = Ink(color: Color(hex: 0xA01C15), firmness: 0)

  var body: some View {
    VStack(spacing: 0) {
      ForEach(words, id: \.self) { Hand($0, ink, lineHeight: 1) }
    }
    .environment(\.em, writing * pixel)
    .rotationEffect(.degrees(-2))
    .onPhoto(x: 336, y: 462, width: 172, height: 144)
    .accessibilityHidden(true)
  }
}
