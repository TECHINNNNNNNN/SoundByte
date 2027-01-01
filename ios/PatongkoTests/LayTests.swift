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

  @Test func thePaperIsABitBiggerThanItsWriting() {
    let paper = Place.bill.paper
    #expect(paper.minX < 132 && paper.minY < 80 && paper.maxX > 1012 && paper.maxY > 716)
    #expect(CGRect(x: 0, y: 0, width: 1110, height: 792).contains(paper)) // And it fits on the picture of the bill
  }
}
