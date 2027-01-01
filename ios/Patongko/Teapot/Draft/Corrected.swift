import SwiftUI

// A line the way you'd correct it with a pen: the words that changed are crossed out, with the new ones after them.
// Word for word, so only the new ones fade in.
struct Corrected: View {
  var was: String?
  let now: String
  let ink: Ink
  var size: CGFloat = 1
  var lineHeight: CGFloat = 1.4

  @Environment(\.em) private var em

  var body: some View {
    Wrap(gap: HandFont(size: size * em).width(of: " ")) {
      ForEach(crossOut(was ?? now, now)) { word in
        Hand(word.text, ink, size: size, lineHeight: now.isThai ? 1.55 : lineHeight)
          .overlay {
            if word.isOld {
              PenStroke.underline
                .drawn(with: ink, width: size * em * 0.085)
                .frame(height: size * em * 0.34)
                .rotationEffect(.degrees(-4))
                .padding(.horizontal, size * em * -0.06)
            }
          }
          .layoutValue(key: Wrap.IsJoined.self, value: word.isJoined)
          .transition(.asymmetric(insertion: .opacity.animation(.easeOut(duration: 0.4)), removal: .identity))
      }
    }
    .accessibilityElement()
    .accessibilityLabel(words)
  }

  private var words: String {
    guard let was, !was.isEmpty, was != now else { return now }
    return "\(now.isEmpty ? "Crossed out" : now), it was: \(was)"
  }
}
