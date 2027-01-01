import SwiftUI

// The teapot with the yellow badge, always warm. Press it to ask something.
struct Teapot: View {
  let press: () -> Void

  var body: some View {
    Steam()
    Button("Ask me anything", action: press)
      .buttonStyle(Outline.teapot)
      .accessibilityLabel("Ask me anything: chat about the news")
      .onPhoto(x: 684, y: 162, width: 828, height: 706)
  }
}

extension Outline {
  // The tray too
  fileprivate static let teapot = Outline(corners: [
    (0, 0.57), (0.037, 0.304), (0.147, 0.189), (0.147, 0.113), (0.239, 0.128), (0.386, 0.075), (0.532, 0),
    (0.643, 0.014), (0.771, 0.128), (0.936, 0.075), (1, 0.189), (1, 0.684), (0.826, 0.932), (0.532, 1),
    (0.239, 0.913), (0.055, 0.76),
  ])
}
