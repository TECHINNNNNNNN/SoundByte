import SwiftUI

// The red "Log in" seal. It's already in the photo, so this is only the button on top of it.
struct Seal: View {
  let press: () -> Void

  var body: some View {
    Button("Log in", action: press)
      .buttonStyle(WetInk())
      .accessibilityLabel("Log in")
      .onPhoto(x: 231, y: 2561, width: 614, height: 197)
  }
}

// Pressing makes the ink dark and wet, and you feel a small tap
private struct WetInk: ButtonStyle {
  @Environment(\.pixel) private var pixel

  func makeBody(configuration: Configuration) -> some View {
    Color(red: 0.43, green: 0.08, blue: 0.04)
      // off the edges, or the paper around the print gets dark too
      .padding(.horizontal, 20 * pixel)
      .padding(.vertical, 18 * pixel)
      .blur(radius: 14 * pixel)
      .blendMode(.multiply)
      .opacity(configuration.isPressed ? 0.6 : 0)
      .contentShape(Rectangle())
      .animation(.easeOut(duration: 0.15), value: configuration.isPressed)
      .sensoryFeedback(.impact, trigger: configuration.isPressed) { _, isPressed in isPressed }
  }
}
