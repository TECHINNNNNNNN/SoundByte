import SwiftUI

// For things printed in the photo. Pressing makes them dark, and you feel a small tap.
// While the server thinks, they get lighter and darker again.
struct Soak: ButtonStyle {
  @Environment(\.pixel) private var pixel
  @Environment(\.accessibilityReduceMotion) private var reduceMotion
  let color: Color
  let margin: CGSize // Off the edges, or the paper around the print gets dark too
  let blur: CGFloat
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
    color
      .padding(.horizontal, margin.width * pixel)
      .padding(.vertical, margin.height * pixel)
      .blur(radius: blur * pixel)
      .blendMode(.multiply)
  }
}
