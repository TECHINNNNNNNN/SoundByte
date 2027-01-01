import SwiftUI

// One paragraph of an answer, in pencil, with its links in blue pen. It can grow while you read: what's already there
// stays exactly as it is, and the new words fade in.
struct Paragraph: View {
  private let text: String
  private let isComing: Bool // The whole answer
  private let isLast: Bool
  private var isOurs = false // Not the model's words

  @Environment(\.em) private var em
  @Environment(\.sheetWidth) private var sheetWidth
  @Environment(\.accessibilityReduceMotion) private var reduceMotion
  @State private var shown: Double

  private static let all = 1_000_000.0 // More letters than any answer has

  init(_ text: String, isComing: Bool, isLast: Bool) {
    (self.text, self.isComing, self.isLast) = (text, isComing, isLast)
    _shown = State(initialValue: isComing ? 0 : Self.all)
  }

  init(ours text: String) {
    self.init(text, isComing: false, isLast: true)
    isOurs = true
  }

  var body: some View {
    let parts = isOurs ? text.ownParts : text.parts(isComing: isComing && isLast)
    let words = parts.map(\.text).joined()
    let hand = HandFont(size: 0.92 * em)
    let line = hand.size * (words.isThai ? 1.55 : 1.4)
    let broken = parts.broken(into: hand.lines(of: words, width: sheetWidth))
    let length = broken.reduce(0) { $0 + $1.text.utf16.count }

    if !parts.isEmpty {
      LineHeight(line: line, ownLine: hand.ownLine) {
        written(broken)
          .font(hand.font)
          .tracking(hand.tracking)
          .textRenderer(renderer(hand, closer: hand.ownLine - line))
          .accessibilityLabel(words)
      }
      .overlayPreferenceValue(Text.LayoutKey.self) { layouts in
        if parts.contains(where: { $0.link != nil }), let text = layouts.first {
          Links(text: text, closer: hand.ownLine - line)
        }
      }
      .onChange(of: length, initial: true) {
        if shown == Self.all { return }
        withAnimation(reduceMotion ? nil : .linear(duration: 0.4)) { shown = Double(length) + HandRenderer.fading }
      }
    }
  }

  private func renderer(_ hand: HandFont, closer: CGFloat) -> GrowingRenderer {
    let seed = Int(text.unicodeScalars.first?.value ?? 0)
    var renderer = HandRenderer(ink: .pencil, letter: hand.size, closer: closer, seed: seed)
    renderer.shown = shown
    return GrowingRenderer(hand: renderer)
  }

  private func written(_ parts: [Part]) -> Text {
    parts.reduce(Text(verbatim: "")) { text, part in
      let ink: Ink = part.link != nil ? .blue : part.isBold ? .firmPencil : .pencil
      let words = Text(verbatim: part.text).foregroundStyle(ink.color)
      return Text("\(text)\(words.customAttribute(Pen(ink: ink, link: part.link)))")
    }
  }
}

// Lies over the links of a text, so you can press them
private struct Links: View {
  let text: Text.LayoutKey.AnchoredLayout
  let closer: CGFloat // Like in the HandRenderer

  @Environment(\.openURL) private var open

  var body: some View {
    GeometryReader { paper in
      let corner = paper[text.origin]

      ForEach(Array(places.enumerated()), id: \.offset) { _, link in
        Button { open(link.address) } label: {
          Color.clear.contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .accessibilityLabel(link.address.host() ?? link.address.absoluteString.replacing("mailto:", with: ""))
        .accessibilityAddTraits(.isLink)
        .frame(width: link.place.width + 8, height: max(34, link.place.height))
        .position(x: corner.x + link.place.midX, y: corner.y + link.place.midY)
      }
    }
  }

  // A link that goes on on the next line has two
  private var places: [(address: URL, place: CGRect)] {
    text.layout.enumerated().flatMap { number, line in
      line.compactMap { run in
        run[Pen.self]?.link.map { ($0, run.typographicBounds.rect.offsetBy(dx: 0, dy: -CGFloat(number) * closer)) }
      }
    }
  }
}
