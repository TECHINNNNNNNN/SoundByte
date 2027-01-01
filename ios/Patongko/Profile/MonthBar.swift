import SwiftUI

// This month as a bar, shaded with a pencil: dark for what's used, light for what's kept. Both in percent.
struct MonthBar: View {
  let used: Int
  let kept: Int

  var body: some View {
    GeometryReader { bar in
      HStack(spacing: 0) {
        shading(every: 5, width: bar.size.width * CGFloat(used) / 100)
        shading(every: 12, width: bar.size.width * CGFloat(kept) / 100)
      }
    }
    .padding(3)
    .overlay { PenStroke.bar.drawn(with: .pencil, width: 1.6) }
    .frame(height: 17)
    .padding(.vertical, 4)
    .accessibilityHidden(true) // The lines around it say the same
  }

  private func shading(every gap: CGFloat, width: CGFloat) -> some View {
    Shading(gap: gap)
      .drawn(with: .pencil, width: 1.7)
      .frame(width: width)
      .clipped()
  }
}

// Slanted lines next to each other, a bit uneven like from a quick hand
private struct Shading: Shape {
  let gap: CGFloat

  func path(in room: CGRect) -> Path {
    let lean = room.height * 0.47
    var dice = Dice(seed: 7)
    var path = Path()
    for x in stride(from: room.minX - lean, to: room.maxX, by: gap) {
      let start = x + dice.roll(gap * 0.12)
      path.move(to: CGPoint(x: start, y: room.maxY))
      path.addLine(to: CGPoint(x: start + lean + dice.roll(gap * 0.12), y: room.minY))
    }
    return path
  }
}
