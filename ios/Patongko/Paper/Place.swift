import SwiftUI

// A flat sheet of paper, and where its corners lie in the photo: top left, top right, bottom right, bottom left.
// Everything is in pixels of the photo.
struct Place {
  let size: CGSize
  let writing: CGFloat // How big the letters on it are
  let corners: [CGPoint]
}

extension Place {
  // Where the whole paper lies. It's a bit bigger than what's written on it.
  var paper: CGRect {
    let (side, edge) = (26.0, 19.0)
    let lay = ProjectionTransform(lay: size, onto: corners)
    let left = CGPoint(x: -side, y: -edge).applying(lay)
    let right = CGPoint(x: size.width + side, y: -edge).applying(lay)
    let bottom = CGPoint(x: size.width / 2, y: size.height + edge).applying(lay)

    let middle = ((left.x + right.x) / 2 + bottom.x) / 2 // Some lie a bit slanted
    let width = right.x - left.x
    return CGRect(x: middle - width / 2, y: left.y, width: width, height: bottom.y - left.y)
  }
}
