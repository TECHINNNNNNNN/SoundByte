import SwiftUI

// A line drawn by hand: a start, and then curves of two bends and an end. It stretches to the room it gets.
struct PenStroke: Shape {
  let box: CGSize
  let start: CGPoint
  let curves: [[CGFloat]]

  func path(in room: CGRect) -> Path {
    let (x, y) = (room.width / box.width, room.height / box.height)
    var path = Path()
    path.move(to: start)
    for c in curves {
      path.addCurve(
        to: CGPoint(x: c[4], y: c[5]),
        control1: CGPoint(x: c[0], y: c[1]),
        control2: CGPoint(x: c[2], y: c[3])
      )
    }
    return path.applying(CGAffineTransform(a: x, b: 0, c: 0, d: y, tx: room.minX, ty: room.minY))
  }
}

extension Shape {
  // With ink that runs thin here and there, like in the HandRenderer
  @MainActor func drawn(with ink: Ink, width: CGFloat) -> some View {
    stroke(ink.color, style: StrokeStyle(lineWidth: width, lineCap: .round, lineJoin: .round))
      .overlay {
        Rectangle()
          .fill(.image(Image(.grain), scale: 4))
          .opacity(0.5)
          .padding(-width) // The line sticks out by half its width
          .blendMode(.destinationOut)
      }
      .compositingGroup()
  }
}

extension PenStroke {
  static let underline = PenStroke(
    box: CGSize(width: 100, height: 6), start: CGPoint(x: 1, y: 3.6),
    curves: [[22, 1.6, 46, 4.8, 66, 2.8], [80, 1.7, 92, 2.6, 99, 3.4]]
  )
  static let circle = PenStroke(
    box: CGSize(width: 200, height: 60), start: CGPoint(x: 58, y: 7),
    curves: [
      [120, -1, 192, 6, 196, 28], [199, 52, 130, 58, 84, 56], [32, 55, 3, 45, 4, 28], [6, 11, 60, 3, 132, 6],
    ]
  )
  // A long, low box
  static let bar = PenStroke(
    box: CGSize(width: 300, height: 17), start: CGPoint(x: 1.6, y: 2),
    curves: [
      [90, 0.8, 200, 2.4, 298.4, 1.4], [299.4, 6, 298.6, 11, 299, 15.6], [200, 14.8, 100, 16.6, 1.2, 15.4],
      [0.8, 11, 1.8, 6, 1, 1.2],
    ]
  )
  static let play = PenStroke(
    box: CGSize(width: 20, height: 21), start: CGPoint(x: 4, y: 2.4),
    curves: [[4.4, 8, 3.7, 13, 4.2, 18.8], [9, 16.4, 13.6, 13.6, 17.8, 10.4], [13.4, 7.4, 8.8, 4.8, 3.6, 2.6]]
  )
  static let stop = PenStroke(
    box: CGSize(width: 20, height: 21), start: CGPoint(x: 3.5, y: 4),
    curves: [
      [8, 3.6, 12, 3.4, 16.6, 3.2], [16.9, 8, 17, 12.6, 17, 17.4], [12.6, 17.7, 8.4, 17.8, 4, 17.8],
      [3.6, 13, 3.3, 8.4, 3.3, 3.6],
    ]
  )
}
