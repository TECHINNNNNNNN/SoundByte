import SwiftUI

extension View {
  // What scrolls on a paper softly disappears at the top and the bottom. A pen may go over the sides.
  func softEdges() -> some View {
    contentMargins(.vertical, SoftEdges.height, for: .scrollContent)
      .scrollClipDisabled()
      .mask { SoftEdges().padding(.horizontal, -20) }
  }
}

struct SoftEdges: View {
  static let height: CGFloat = 10

  var body: some View {
    VStack(spacing: 0) {
      LinearGradient(colors: [.clear, .black], startPoint: .top, endPoint: .bottom).frame(height: Self.height)
      Color.black
      LinearGradient(colors: [.black, .clear], startPoint: .top, endPoint: .bottom).frame(height: Self.height)
    }
  }
}
