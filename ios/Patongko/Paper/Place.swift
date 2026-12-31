import CoreGraphics

// A flat sheet of paper, and where its corners lie in the photo: top left, top right, bottom right, bottom left.
// Everything is in pixels of the photo.
struct Place {
  let size: CGSize
  let writing: CGFloat // How big the letters on it are
  let corners: [CGPoint]
}
