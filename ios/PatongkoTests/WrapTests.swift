import CoreGraphics
import Testing
@testable import Patongko

struct WrapTests {
  @Test func goesOnUnderneathWhenTheLineIsFull() {
    let sizes = [CGSize(width: 40, height: 20), CGSize(width: 40, height: 30), CGSize(width: 50, height: 20)]
    let places = Wrap.places(of: sizes, width: 100, gap: 10)
    #expect(places.map(\.origin) == [CGPoint(x: 0, y: 0), CGPoint(x: 50, y: 0), CGPoint(x: 0, y: 30)])
  }

  @Test func whatIsJoinedHasNoGapAndMayStickOutALittle() {
    let sizes = [CGSize(width: 50, height: 20), CGSize(width: 45, height: 20), CGSize(width: 10, height: 20)]
    let places = Wrap.places(of: sizes, joined: [1, 2], width: 100, gap: 10)
    #expect(places.map(\.origin) == [.zero, CGPoint(x: 50, y: 0), CGPoint(x: 95, y: 0)])
  }

  @Test func somethingTooWideStillGetsItsOwnLine() {
    let places = Wrap.places(of: [CGSize(width: 200, height: 20), CGSize(width: 10, height: 20)], width: 100, gap: 10)
    #expect(places.map(\.origin) == [.zero, CGPoint(x: 0, y: 20)])
  }
}
