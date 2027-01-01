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
  static let plus = Drawing { pen in
    pen.move(to: CGPoint(x: 12.1, y: 4.3))
    pen.addCurve(to: CGPoint(x: 12, y: 19.7), control1: CGPoint(x: 11.8, y: 9.5), control2: CGPoint(x: 12.2, y: 14.6))
    pen.move(to: CGPoint(x: 4.3, y: 12.2))
    pen.addCurve(to: CGPoint(x: 19.8, y: 11.9), control1: CGPoint(x: 9.5, y: 11.8), control2: CGPoint(x: 14.6, y: 12.1))
  }
  // A calendar, because these two stop and start the episodes, not the sound
  static let pause = Drawing { pen in
    calendar(&pen)
    pen.addLines([CGPoint(x: 10.3, y: 13), CGPoint(x: 10.2, y: 17.2)])
    pen.addLines([CGPoint(x: 13.8, y: 12.9), CGPoint(x: 13.9, y: 17.1)])
  }
  static let start = Drawing { pen in
    calendar(&pen)
    pen.addLines([CGPoint(x: 8.9, y: 15), CGPoint(x: 11.2, y: 17.3), CGPoint(x: 15.2, y: 13)])
  }
  private static let calendar: @Sendable (inout Path) -> Void = { pen in
    pen.addLines([CGPoint(x: 4.2, y: 6.3), CGPoint(x: 19.8, y: 6.1), CGPoint(x: 20, y: 19.9), CGPoint(x: 4.3, y: 20)])
    pen.closeSubpath()
    pen.addLines([CGPoint(x: 4.3, y: 10.3), CGPoint(x: 19.7, y: 10.1)])
    pen.addLines([CGPoint(x: 8.3, y: 3.6), CGPoint(x: 8.4, y: 7.8)])
    pen.addLines([CGPoint(x: 15.7, y: 3.5), CGPoint(x: 15.7, y: 7.8)])
  }
  static let bin = Drawing { pen in
    pen.addLines([CGPoint(x: 4, y: 6.3), CGPoint(x: 20, y: 5.9)])
    pen.addLines([CGPoint(x: 9, y: 6), CGPoint(x: 9, y: 3.6), CGPoint(x: 15, y: 3.5), CGPoint(x: 15, y: 5.8)])
    pen.addLines([CGPoint(x: 6, y: 6.3), CGPoint(x: 7, y: 20.6), CGPoint(x: 17, y: 20.5), CGPoint(x: 18.1, y: 6)])
    pen.addLines([CGPoint(x: 10.2, y: 10), CGPoint(x: 10.5, y: 17)])
    pen.addLines([CGPoint(x: 14, y: 10), CGPoint(x: 13.8, y: 17)])
  }
  static let out = Drawing { pen in
    pen.addLines([CGPoint(x: 13, y: 4), CGPoint(x: 5, y: 3.8), CGPoint(x: 5.2, y: 20.1), CGPoint(x: 13.2, y: 19.9)])
    pen.addLines([CGPoint(x: 10, y: 12), CGPoint(x: 20.5, y: 11.9)])
    pen.addLines([CGPoint(x: 16.5, y: 7.8), CGPoint(x: 20.7, y: 11.9), CGPoint(x: 16.6, y: 16.2)])
  }
  static let headphones = Drawing { pen in
    pen.move(to: CGPoint(x: 4.4, y: 15.6))
    pen.addCurve(to: CGPoint(x: 12, y: 4.5), control1: CGPoint(x: 3.7, y: 8.6), control2: CGPoint(x: 6.9, y: 4.5))
    pen.addCurve(to: CGPoint(x: 19.6, y: 15.5), control1: CGPoint(x: 17.1, y: 4.5), control2: CGPoint(x: 20.2, y: 8.5))
    for (ear, side) in [(4.4, 1.0), (19.6, -1.0)] { // The right one is the left one in a mirror
      pen.move(to: CGPoint(x: ear, y: 14.3))
      pen.addCurve(
        to: CGPoint(x: ear + side * 3.1, y: 15.9),
        control1: CGPoint(x: ear + side * 2, y: 13.7), control2: CGPoint(x: ear + side * 3.1, y: 14.4)
      )
      pen.addLine(to: CGPoint(x: ear + side * 3.1, y: 18.6))
      pen.addCurve(
        to: CGPoint(x: ear + side * 0.2, y: 19.9),
        control1: CGPoint(x: ear + side * 3.1, y: 19.9), control2: CGPoint(x: ear + side * 1.9, y: 20.5)
      )
      pen.closeSubpath()
    }
  }
  static let done = Drawing { pen in
    pen.addLines([CGPoint(x: 4.5, y: 12.8), CGPoint(x: 9.5, y: 18), CGPoint(x: 19.8, y: 5.6)])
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
