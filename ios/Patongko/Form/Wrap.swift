import SwiftUI

// Puts things next to each other, and goes on underneath when the line is full
struct Wrap: Layout {
  let gap: CGFloat

  func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
    let places = places(of: subviews, width: proposal.width ?? .infinity)
    return CGSize(width: places.map(\.maxX).max() ?? 0, height: places.map(\.maxY).max() ?? 0)
  }

  func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
    for (subview, place) in zip(subviews, places(of: subviews, width: bounds.width)) {
      subview.place(at: CGPoint(x: bounds.minX + place.minX, y: bounds.minY + place.minY), proposal: .unspecified)
    }
  }

  private func places(of subviews: Subviews, width: CGFloat) -> [CGRect] {
    Self.places(of: subviews.map { $0.sizeThatFits(.unspecified) }, width: width, gap: gap)
  }

  static func places(of sizes: [CGSize], width: CGFloat, gap: CGFloat) -> [CGRect] {
    var places: [CGRect] = []
    for size in sizes {
      var corner = places.last.map { CGPoint(x: $0.maxX + gap, y: $0.minY) } ?? .zero
      if corner.x > 0, corner.x + size.width > width {
        corner = CGPoint(x: 0, y: places.map(\.maxY).max() ?? 0)
      }
      places.append(CGRect(origin: corner, size: size))
    }
    return places
  }
}
