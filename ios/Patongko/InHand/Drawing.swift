import SwiftUI

// A small drawing for a button, each line one stroke of a pen, in a box of 24 by 24.
// The same ones as the website's drawings.ts, and a few more.
struct Drawing: Shape {
  let lines: @Sendable (inout Path) -> Void

  func path(in room: CGRect) -> Path {
    var path = Path()
    lines(&path)
    return path.applying(
      CGAffineTransform(translationX: room.minX, y: room.minY).scaledBy(x: room.width / 24, y: room.height / 24)
    )
  }
}

extension Drawing {
  static let list = Drawing { pen in
    for (height, tilt) in [(6.0, 0.3), (12.2, -0.3), (17.8, 0.2)] {
      pen.move(to: CGPoint(x: 4, y: height))
      pen.addLine(to: CGPoint(x: 4.3, y: height))
      pen.move(to: CGPoint(x: 8, y: height))
      pen.addLine(to: CGPoint(x: 20, y: height + tilt))
    }
  }
  static let pencil = Drawing { pen in
    pen.move(to: CGPoint(x: 4.5, y: 19.6))
    pen.addLine(to: CGPoint(x: 5.5, y: 15))
    pen.addLine(to: CGPoint(x: 16.2, y: 4.2))
    pen.addCurve(to: CGPoint(x: 19.5, y: 4.4), control1: CGPoint(x: 17.4, y: 3.2), control2: CGPoint(x: 18.7, y: 3.5))
    pen.addCurve(to: CGPoint(x: 19.5, y: 7.6), control1: CGPoint(x: 20.4, y: 5.3), control2: CGPoint(x: 20.5, y: 6.6))
    pen.addLine(to: CGPoint(x: 8.9, y: 18.4))
    pen.closeSubpath()
    pen.move(to: CGPoint(x: 14.3, y: 6.2))
    pen.addLine(to: CGPoint(x: 17.7, y: 9.5))
  }
  static let box = Drawing { pen in
    pen.move(to: CGPoint(x: 3.2, y: 4.2))
    pen.addQuadCurve(to: CGPoint(x: 20.6, y: 3.2), control: CGPoint(x: 12, y: 2.8))
    pen.addQuadCurve(to: CGPoint(x: 20.9, y: 20.4), control: CGPoint(x: 21.5, y: 12))
    pen.addQuadCurve(to: CGPoint(x: 3.4, y: 21), control: CGPoint(x: 12, y: 21.3))
    pen.addQuadCurve(to: CGPoint(x: 3.6, y: 3.3), control: CGPoint(x: 2.7, y: 12))
  }
  // A quick one, so it runs out of the box
  static let tick = Drawing { pen in
    pen.move(to: CGPoint(x: 6, y: 11.6))
    pen.addQuadCurve(to: CGPoint(x: 10.8, y: 18), control: CGPoint(x: 9, y: 14.2))
    pen.addQuadCurve(to: CGPoint(x: 22.6, y: 0.6), control: CGPoint(x: 14.6, y: 8.4))
  }
  static let back = Drawing { pen in
    pen.move(to: CGPoint(x: 9, y: 5))
    pen.addLine(to: CGPoint(x: 3.6, y: 10.2))
    pen.addLine(to: CGPoint(x: 9.2, y: 15.3))
    pen.move(to: CGPoint(x: 4, y: 10.2))
    pen.addCurve(to: CGPoint(x: 20, y: 19), control1: CGPoint(x: 11, y: 9.7), control2: CGPoint(x: 18.5, y: 9.8))
  }
  static let again = Drawing { pen in
    pen.addArc(
      center: CGPoint(x: 12, y: 12.6), radius: 7.6, startAngle: .degrees(14), endAngle: .degrees(313), clockwise: false
    )
    pen.move(to: CGPoint(x: 17.7, y: 2.8))
    pen.addLine(to: CGPoint(x: 17.4, y: 7.2))
    pen.addLine(to: CGPoint(x: 13, y: 7.4))
  }
  static let cross = Drawing { pen in
    pen.move(to: CGPoint(x: 5, y: 5.2))
    pen.addCurve(to: CGPoint(x: 19, y: 19), control1: CGPoint(x: 9.7, y: 9.6), control2: CGPoint(x: 14, y: 14))
    pen.move(to: CGPoint(x: 19, y: 4.8))
    pen.addCurve(to: CGPoint(x: 5.2, y: 19.2), control1: CGPoint(x: 14.3, y: 9.6), control2: CGPoint(x: 9.7, y: 14))
  }
}
