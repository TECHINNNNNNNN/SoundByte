import SwiftUI

// Puts things next to each other, and goes on underneath when the line is full
struct Wrap: Layout {
  let gap: CGFloat

  // For something that comes right behind the last one, like a comma
  struct IsJoined: LayoutValueKey { static let defaultValue = false }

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
    let joined = subviews.indices.filter { subviews[$0][IsJoined.self] }
    return Self.places(of: subviews.map { $0.sizeThatFits(.unspecified) }, joined: joined, width: width, gap: gap)
  }

  static func places(of sizes: [CGSize], joined: [Int] = [], width: CGFloat, gap: CGFloat) -> [CGRect] {
    var places: [CGRect] = []
    for (i, size) in sizes.enumerated() {
      let isJoined = joined.contains(i)
      var corner = places.last.map { CGPoint(x: $0.maxX + (isJoined ? 0 : gap), y: $0.minY) } ?? .zero
      // A comma may stick out a little, because no line starts with one
      if corner.x > 0, corner.x + size.width > width + (isJoined ? gap : 0) {
        corner = CGPoint(x: 0, y: places.map(\.maxY).max() ?? 0)
      }
      places.append(CGRect(origin: corner, size: size))
    }
    return places
  }
}
