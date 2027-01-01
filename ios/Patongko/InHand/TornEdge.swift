import SwiftUI

// A sheet torn off at the top. It's torn the same way every time.
struct TornEdge: Shape {
  private static let teeth = 60

  func path(in paper: CGRect) -> Path {
    var path = Path()
    path.move(to: CGPoint(x: paper.minX, y: paper.maxY))
    for tooth in 0..<Self.teeth {
      let deep = 2 + 3 * abs(sin(Double(tooth) * 12.9) * cos(Double(tooth) * 4.1))
      let across = CGFloat(tooth) / CGFloat(Self.teeth - 1)
      path.addLine(to: CGPoint(x: paper.minX + across * paper.width, y: paper.minY + deep))
    }
    path.addLine(to: CGPoint(x: paper.maxX, y: paper.maxY))
    path.closeSubpath()
    return path
  }
}
