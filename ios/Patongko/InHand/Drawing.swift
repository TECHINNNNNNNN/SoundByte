import SwiftUI

// A small drawing for a button, each line one stroke of a pen, in a box of 24 by 24.
// The same ones as the website's drawings.ts, and one more.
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
