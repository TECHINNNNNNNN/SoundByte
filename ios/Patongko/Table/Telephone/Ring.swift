import SwiftUI

// One ring of the bell inside shakes the handset: it hops on the hook, starts softly and dies out.
// `time` goes from 0 to 1.
struct Ring: ViewModifier, Animatable {
  @Environment(\.pixel) private var pixel
  var animatableData: Double

  init(time: Double) {
    animatableData = time
  }

  func body(content: Content) -> some View {
    let shake = Self.shake(at: animatableData)
    content
      .rotationEffect(shake.tilt, anchor: UnitPoint(x: 390 / 1520, y: 255 / 2688)) // The middle of the handset
      .offset(y: -shake.hop * 330 * pixel)
  }

  private static let shakes = 45
  private static let hops = (0..<shakes).map { $0 % 2 == 0 ? 0 : Double.random(in: 0.0035...0.0075) }
  private static let tilts = (0..<shakes).map { _ in Double.random(in: -0.15...0.15) }

  // How far it's off the hook, in parts of its height, and how much it leans
  static func shake(at time: Double) -> (hop: Double, tilt: Angle) {
    let number = Int((min(max(time, 0), 1) * Double(shakes - 1)).rounded())
    let force = min(1, Double(number) / 4, Double(shakes - 1 - number) / 10)
    return (hops[number] * force, .degrees(tilts[number] * force))
  }
}
