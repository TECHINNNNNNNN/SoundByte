import SwiftUI

// The red seal, "Log in" or "Sign up". It's already in the photo, so this is only the button on top of it.
struct Seal: View {
  let name: String
  let isSending: Bool
  let press: () -> Void

  var body: some View {
    Button(name, action: press)
      .buttonStyle(WetInk(isSending: isSending))
      .accessibilityLabel(isSending ? "One moment" : name)
      .onPhoto(x: 231, y: 2561, width: 614, height: 197)
  }
}

// Pressing makes the ink dark and wet, and you feel a small tap. It dries and gets wet again until the server answers.
private struct WetInk: ButtonStyle {
  @Environment(\.pixel) private var pixel
  @Environment(\.accessibilityReduceMotion) private var reduceMotion
  let isSending: Bool

  func makeBody(configuration: Configuration) -> some View {
    ZStack {
      if isSending {
        ink.phaseAnimator([0.6, reduceMotion ? 0.6 : 0.1]) { ink, wet in
          ink.opacity(wet)
        } animation: { _ in .easeInOut(duration: 1.2) }
      } else {
        ink.opacity(configuration.isPressed ? 0.6 : 0)
      }
    }
    .contentShape(Rectangle())
    .animation(.easeOut(duration: 0.15), value: configuration.isPressed)
    .sensoryFeedback(.impact, trigger: configuration.isPressed) { _, isPressed in isPressed }
  }

  private var ink: some View {
    Color(red: 0.43, green: 0.08, blue: 0.04)
      // off the edges, or the paper around the print gets dark too
      .padding(.horizontal, 20 * pixel)
      .padding(.vertical, 18 * pixel)
      .blur(radius: 14 * pixel)
      .blendMode(.multiply)
  }
}
