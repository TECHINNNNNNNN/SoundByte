import CoreGraphics

// Where the photo of the table lies on the screen
struct TablePage {
  static let photo = CGSize(width: 1520, height: 2688)
  // This much of the left and right side may be cut off
  static let spare: CGFloat = 60

  let screen: CGSize

  // How big one pixel of the photo is on this screen. The photo fills it, unless that would cut off something you need.
  var pixel: CGFloat {
    min(
      max(screen.width / Self.photo.width, screen.height / Self.photo.height),
      screen.width / (Self.photo.width - 2 * Self.spare)
    )
  }

  var size: CGSize { CGSize(width: Self.photo.width * pixel, height: Self.photo.height * pixel) }
  var left: CGFloat { (screen.width - size.width) / 2 }
  // It stands on the bottom edge. On a tall phone more wall goes above it.
  var top: CGFloat { screen.height - size.height }
}
