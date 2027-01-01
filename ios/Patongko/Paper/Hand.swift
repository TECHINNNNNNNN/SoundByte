import SwiftUI

// Handwriting on a sheet. Sizes are in em. When the words change, the new ones come in softly.
struct Hand: View {
  @Environment(\.em) private var em
  @Environment(\.sheetWidth) private var sheetWidth
  private let text: String
  private let ink: Ink
  private let size: CGFloat
  private let lineHeight: CGFloat
  private let lines: Int

  // `lines` is how many lines of the sheet it may take. The end of a longer text is left out.
  init(_ text: String, _ ink: Ink, size: CGFloat = 1, lineHeight: CGFloat = 1.28, lines: Int = .max) {
    self.text = text
    self.ink = ink
    self.size = size
    self.lineHeight = lineHeight
    self.lines = lines
  }

  var body: some View {
    let hand = HandFont(size: size * em)
    let line = hand.size * lineHeight

    LineHeight(line: line, ownLine: hand.ownLine) {
      Text(hand.lines(of: text, width: sheetWidth, atMost: lines).joined(separator: "\n"))
        .font(hand.font)
        .tracking(hand.tracking)
        .foregroundStyle(ink.color)
        .textRenderer(HandRenderer(ink: ink, letter: hand.size, closer: hand.ownLine - line))
        .accessibilityLabel(text)
    }
    .id(text)
    .transition(.opacity)
  }
}
