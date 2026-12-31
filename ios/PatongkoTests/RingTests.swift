import Testing
@testable import Patongko

struct RingTests {
  @Test func theHandsetLiesStillBeforeAndAfter() {
    for time in [0.0, 1, 2] {
      let shake = Ring.shake(at: time)
      #expect(shake.hop == 0 && shake.tilt.degrees == 0)
    }
  }

  @Test func inBetweenItOnlyShakesALittle() {
    let shakes = (1..<44).map { Ring.shake(at: Double($0) / 44) }
    #expect(shakes.contains { $0.hop > 0 })
    #expect(shakes.allSatisfy { $0.hop < 0.01 && abs($0.tilt.degrees) <= 0.15 })
  }
}
