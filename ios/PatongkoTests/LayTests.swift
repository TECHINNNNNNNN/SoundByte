import SwiftUI
import Testing
@testable import Patongko

struct LayTests {
  @Test func eachCornerOfASheetLandsOnItsOwnSpot() {
    for place in [Place.bill, .orderBook, .cover, .slip] {
      let lay = ProjectionTransform(lay: place.size, onto: place.corners)
      let (w, h) = (place.size.width, place.size.height)
      let sheet = [CGPoint(x: 0, y: 0), CGPoint(x: w, y: 0), CGPoint(x: w, y: h), CGPoint(x: 0, y: h)]

      for (corner, spot) in zip(sheet, place.corners) {
        let landed = corner.applying(lay)
        #expect(abs(landed.x - spot.x) < 0.001 && abs(landed.y - spot.y) < 0.001)
      }
    }
  }
}
