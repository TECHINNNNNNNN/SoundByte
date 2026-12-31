import CoreGraphics

// Where the papers lie on the photo of the table. The website counts in units of 2 pixels, so its numbers are half of these.
extension Place {
  // Counted from the corner of the bill's own picture
  static let bill = Place(
    size: CGSize(width: 896, height: 636), writing: 62,
    corners: [CGPoint(x: 132, y: 80), CGPoint(x: 1012, y: 80), CGPoint(x: 1028, y: 716), CGPoint(x: 112, y: 716)]
  )
  static let orderBook = Place(
    size: CGSize(width: 884, height: 586), writing: 66,
    corners: [
      CGPoint(x: 250, y: 1980), CGPoint(x: 1120, y: 1980), CGPoint(x: 1150, y: 2564), CGPoint(x: 248, y: 2564),
    ]
  )
  // The brown cover that sticks out from under the order book
  static let cover = Place(
    size: CGSize(width: 642, height: 88), writing: 58,
    corners: [
      CGPoint(x: 1248, y: 1920), CGPoint(x: 1300, y: 2560), CGPoint(x: 1212, y: 2560), CGPoint(x: 1160, y: 1920),
    ]
  )
  // The slip of paper under the telephone
  static let slip = Place(
    size: CGSize(width: 564, height: 184), writing: 58,
    corners: [CGPoint(x: 232, y: 828), CGPoint(x: 792, y: 828), CGPoint(x: 804, y: 988), CGPoint(x: 230, y: 1020)]
  )
}
