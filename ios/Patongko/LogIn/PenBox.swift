import SwiftUI

// A box drawn around with a pen. The lines bend a little, like a hand would draw them.
struct PenBox: Shape {
  func path(in box: CGRect) -> Path {
    let bend = box.height * 0.03
    var path = Path()
    path.move(to: CGPoint(x: box.minX, y: box.minY + bend))
    path.addQuadCurve(
      to: CGPoint(x: box.maxX, y: box.minY),
      control: CGPoint(x: box.width * 0.4, y: box.minY - bend)
    )
    path.addQuadCurve(
      to: CGPoint(x: box.maxX - bend, y: box.maxY),
      control: CGPoint(x: box.maxX + bend, y: box.midY)
    )
    path.addQuadCurve(
      to: CGPoint(x: box.minX + bend, y: box.maxY - bend),
      control: CGPoint(x: box.width * 0.6, y: box.maxY + bend)
    )
    // Goes a little past the corner where it started
    path.addQuadCurve(
      to: CGPoint(x: box.minX, y: box.minY - bend),
      control: CGPoint(x: box.minX - bend, y: box.midY)
    )
    return path
  }
}
