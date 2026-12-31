import SwiftUI

// Whatever you press on a paper sinks in a little, and you feel a small tap
struct Pressed: ButtonStyle {
  func makeBody(configuration: Configuration) -> some View {
    configuration.label
      .contentShape(Rectangle())
      .scaleEffect(configuration.isPressed ? 0.97 : 1)
      .animation(.easeOut(duration: configuration.isPressed ? 0.09 : 0.2), value: configuration.isPressed)
      .sensoryFeedback(.impact, trigger: configuration.isPressed) { _, isPressed in isPressed }
  }
}
