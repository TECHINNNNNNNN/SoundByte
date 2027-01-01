import SwiftUI

extension EnvironmentValues {
  // How big one pixel of the photo is on this screen. The page sets it, everything on the photo can read it.
  @Entry var pixel: CGFloat = 1
}

extension View {
  // Puts something on the photo. The place is in pixels of the photo.
  func onPhoto(x: CGFloat, y: CGFloat, width: CGFloat, height: CGFloat) -> some View {
    onPhoto(CGRect(x: x, y: y, width: width, height: height))
  }

  func onPhoto(_ place: CGRect) -> some View {
    modifier(OnPhoto(place: place))
  }
}

private struct OnPhoto: ViewModifier {
  @Environment(\.pixel) private var pixel
  let place: CGRect

  func body(content: Content) -> some View {
    content
      .frame(width: place.width * pixel, height: place.height * pixel)
      .position(x: place.midX * pixel, y: place.midY * pixel)
  }
}
