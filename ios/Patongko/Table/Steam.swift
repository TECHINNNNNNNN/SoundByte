import SwiftUI

// There's always tea, so there's always steam. Two clouds rise after each other from the spout.
struct Steam: View {
  @Environment(\.accessibilityReduceMotion) private var reduceMotion

  var body: some View {
    // Slow enough that 30 pictures a second is plenty, and easy on the battery
    TimelineView(.animation(minimumInterval: 1 / 30, paused: reduceMotion)) { now in
      let time = reduceMotion ? 0.5 : now.date.timeIntervalSinceReferenceDate / 9
      ZStack {
        Cloud(age: time.truncatingRemainder(dividingBy: 1))
        if !reduceMotion { Cloud(age: (time + 0.5).truncatingRemainder(dividingBy: 1)) }
      }
    }
    .onPhoto(x: 668, y: 4, width: 220, height: 264)
    .allowsHitTesting(false)
    .accessibilityHidden(true)
  }
}

// `age` goes from 0, where it leaves the spout, to 1, where it's gone
private struct Cloud: View {
  let age: Double
  private let spout = UnitPoint(x: 0.18, y: 0.98)

  var body: some View {
    Image(.steam)
      .resizable()
      .scaleEffect(x: -1) // On this photo the spout points the other way
      .scaleEffect(x: 0.8 + 0.32 * age, y: 0.72 + 0.38 * age, anchor: spout)
      .opacity(1 - abs(age * 2 - 1))
  }
}
