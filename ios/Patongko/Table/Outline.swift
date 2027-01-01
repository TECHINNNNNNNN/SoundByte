import SwiftUI

// The outline of something in the photo, so you can press all of it and nothing next to it. You feel a small tap.
// The corners are parts of the room it gets, from 0 to 1.
struct Outline: ButtonStyle {
  let corners: [(CGFloat, CGFloat)]

  func makeBody(configuration: Configuration) -> some View {
    Color.clear
      .contentShape(Corners(corners: corners))
      .sensoryFeedback(.impact, trigger: configuration.isPressed) { _, isPressed in isPressed }
  }
}

private struct Corners: Shape {
  let corners: [(CGFloat, CGFloat)]

  func path(in room: CGRect) -> Path {
    var path = Path()
    path.addLines(corners.map { CGPoint(x: $0.0 * room.width, y: $0.1 * room.height) })
    path.closeSubpath()
    return path
  }
}
