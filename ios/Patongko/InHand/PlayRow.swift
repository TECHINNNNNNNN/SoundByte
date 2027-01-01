import SwiftUI

// Plays an episode or a clip: "Listen to the newest" with its day behind it, or how far it is
struct PlayRow: View {
  let words: String
  var day: String?
  let track: Track
  let sound: Sound

  @Environment(\.em) private var em

  var body: some View {
    let isOn = sound.playing == track

    VStack(alignment: .leading, spacing: 0) {
      Button { sound.toggle(track) } label: {
        HStack(spacing: em * 0.5) {
          (isOn ? PenStroke.stop : .play)
            .drawn(with: .red, width: em * 0.1)
            .frame(width: em * 1.1, height: em * 1.2)
          Hand(isOn ? "Stop" : words, .red)
            .underlined(.red)
          if isOn { Clock(sound: sound) } else if let day { Hand(day, .pencil, lines: 1) }
        }
        .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
      }
      .buttonStyle(Pressed())
      .accessibilityLabel(isOn ? "Stop" : [words, day].compactMap(\.self).joined(separator: ", "))
      PlayLine(track: track, sound: sound)
    }
    .animation(.easeOut(duration: 0.2), value: isOn)
  }
}

// "1:05 of 5:12", or only "1:05"
struct Clock: View {
  let sound: Sound
  var withLength = true

  var body: some View {
    let isShort = !withLength || sound.length == 0
    Hand(isShort ? sound.seconds.minutes : "\(sound.seconds.minutes) of \(sound.length.minutes)", .pencil)
  }
}
