import CoreGraphics

// Where the photo of the account book lies on the screen
struct BookPage {
  static let photo = CGSize(width: 1520, height: 3304)
  // Just under the "Log in" seal. The keyboard never covers what's above it.
  static let underSeal: CGFloat = 2790

  let screen: CGSize
  let keyboardTop: CGFloat

  // How big one pixel of the photo is on this screen
  var pixel: CGFloat { screen.width / Self.photo.width }

  var size: CGSize { CGSize(width: Self.photo.width * pixel, height: Self.photo.height * pixel) }

  // The photo is as wide as the screen and stands on its bottom edge. The keyboard pushes it up.
  var top: CGFloat {
    min(screen.height - size.height, keyboardTop - Self.underSeal * pixel)
  }
}
