import SwiftUI

extension EnvironmentValues {
  // How big the writing is on the sheet you're on. Sizes on a sheet are counted in this, like em on the web.
  @Entry var em: CGFloat = 17
  @Entry var sheetWidth: CGFloat = .infinity
}

// What's written on a paper that lies on the table
struct Sheet<Writing: View>: View {
  @Environment(\.pixel) private var pixel
  let place: Place
  @ViewBuilder let writing: Writing

  var body: some View {
    let size = CGSize(width: place.size.width * pixel, height: place.size.height * pixel)
    let corners = place.corners.map { CGPoint(x: $0.x * pixel, y: $0.y * pixel) }

    writing
      .environment(\.em, place.writing * pixel)
      .environment(\.sheetWidth, size.width)
      .frame(width: size.width, height: size.height, alignment: .topLeading)
      .projectionEffect(ProjectionTransform(lay: size, onto: corners))
      .blendMode(.multiply)
  }
}
