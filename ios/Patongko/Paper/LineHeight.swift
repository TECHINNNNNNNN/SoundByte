import SwiftUI

// Makes room for a text whose lines are closer together than the font wants. The HandRenderer draws them there.
struct LineHeight: Layout {
  let line: CGFloat
  let ownLine: CGFloat

  func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
    let own = ownSize(of: subviews[0], width: proposal.width)
    return CGSize(width: own.width, height: (own.height / ownLine).rounded() * line)
  }

  func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
    let own = ownSize(of: subviews[0], width: bounds.width)
    subviews[0].place(
      at: CGPoint(x: bounds.minX, y: bounds.minY - (ownLine - line) / 2),
      proposal: ProposedViewSize(own)
    )
  }

  private func ownSize(of text: LayoutSubview, width: CGFloat?) -> CGSize {
    text.sizeThatFits(ProposedViewSize(width: width, height: nil))
  }
}
