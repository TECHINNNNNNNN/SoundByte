import SwiftUI

// Words in the photo that you can press. The pen goes over the line under them once more.
struct BookLink: View {
  let name: String
  let place: CGRect // Bigger than the words, because a finger needs more room than an eye
  let line: CGRect
  let press: () -> Void

  var body: some View {
    Button(name, action: press)
      .buttonStyle(OverTheLine(place: place, line: line))
      .accessibilityLabel(name)
      .onPhoto(place)
  }
}

private struct OverTheLine: ButtonStyle {
  @Environment(\.pixel) private var pixel
  let place: CGRect
  let line: CGRect

  func makeBody(configuration: Configuration) -> some View {
    Color.clear
      .contentShape(Rectangle())
      .overlay {
        Capsule()
          .fill(InkBox.ink)
          .frame(width: line.width * pixel, height: 9 * pixel)
          .rotationEffect(.degrees(-0.3))
          .position(x: (line.midX - place.minX) * pixel, y: (line.midY - place.minY) * pixel)
          .opacity(configuration.isPressed ? 1 : 0)
      }
      .animation(.easeOut(duration: configuration.isPressed ? 0.09 : 0.3), value: configuration.isPressed)
      .sensoryFeedback(.impact, trigger: configuration.isPressed) { _, isPressed in isPressed }
  }
}
