import SwiftUI

extension View {
  // What scrolls on a paper softly disappears at the top and the bottom. A pen may go over the sides.
  // When it scrolls all the way up, it also stays clear of the X in the corner.
  func softEdges(aroundCross: Bool = false) -> some View {
    contentMargins(.vertical, SoftEdges.height, for: .scrollContent)
      .scrollClipDisabled()
      .mask {
        SoftEdges()
          .overlay(alignment: .topTrailing) {
            if aroundCross {
              Circle()
                .frame(width: 56, height: 56)
                .blur(radius: 5)
                .offset(y: -14) // Its middle is the middle of the X
                .blendMode(.destinationOut)
            }
          }
          .padding(.horizontal, -20)
          .compositingGroup()
      }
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
