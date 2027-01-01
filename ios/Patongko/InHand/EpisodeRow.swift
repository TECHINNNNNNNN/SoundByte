import SwiftUI

// One line of the list: the day in pencil and "Listen" in red, like dishes and prices on an old menu
struct EpisodeRow: View {
  static let height: CGFloat = 44 // Enough for a finger

  let day: Month.Day
  let track: Track
  let sound: Sound
  let press: () -> Void

  @Environment(\.em) private var em

  var body: some View {
    let isOn = sound.playing == track

    VStack(spacing: 0) {
      Button(action: press) {
        HStack(spacing: em * 0.45) {
          Hand(day.name, .pencil)
          if isOn {
            Clock(sound: sound, withLength: false)
              .padding(.leading, em * 0.5)
          }
          Spacer(minLength: 0)
          (isOn ? PenStroke.stop : .play)
            .drawn(with: .red, width: em * 0.08)
            .frame(width: em * 0.9, height: em * 0.95)
          Hand(isOn ? "Stop" : "Listen", .red)
            .underlined(.red)
            .frame(width: em * 2.9, alignment: .leading) // The same for both words, so nothing moves
        }
        .frame(height: Self.height)
      }
      .buttonStyle(Pressed())
      .accessibilityLabel("\(isOn ? "Stop" : "Listen to") \(track.name), \(day.episode.createdAt.day())")
      if isOn || sound.failed == track { PlayLine(track: track, sound: sound) }
    }
    .animation(.easeOut(duration: 0.2), value: isOn)
  }
}
