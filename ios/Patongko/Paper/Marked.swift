import SwiftUI

extension View {
  // A line under words you can press
  func underlined(_ ink: Ink) -> some View { modifier(Underlined(ink: ink)) }
  // A circle around the main thing to press
  func circled(_ ink: Ink) -> some View { modifier(Circled(ink: ink)) }
}

private struct Underlined: ViewModifier {
  @Environment(\.em) private var em
  let ink: Ink

  func body(content: Content) -> some View {
    content
      .padding(.bottom, em * 0.16)
      .overlay(alignment: .bottom) {
        PenStroke.underline
          .drawn(with: ink, width: em * 0.09)
          .frame(height: em * 0.3)
      }
  }
}

private struct Circled: ViewModifier {
  @Environment(\.em) private var em
  let ink: Ink

  func body(content: Content) -> some View {
    content
      .padding(.horizontal, em * 1.2)
      .padding(.vertical, em * 0.38)
      .overlay { PenStroke.circle.drawn(with: ink, width: em * 0.09) }
  }
}
