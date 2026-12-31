import SwiftUI

// On a tall phone the wall goes on above the photo. Its lowest 32 pixels lie over the photo and fade into it.
struct MoreWall: View {
  private let fade = LinearGradient(
    stops: [.init(color: .black, location: 0.952), .init(color: .clear, location: 1)],
    startPoint: .top, endPoint: .bottom
  )

  var body: some View {
    Image(.wall)
      .resizable()
      .mask(fade)
      .onPhoto(x: 0, y: -640, width: 1520, height: 672)
      .accessibilityHidden(true)
  }
}
