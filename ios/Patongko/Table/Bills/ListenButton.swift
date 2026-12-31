import SwiftUI

// Plays or stops one episode
struct ListenButton: View {
  let track: Track
  let sound: Sound

  @Environment(\.em) private var em

  var body: some View {
    let isOn = sound.playing == track

    Button { sound.toggle(track) } label: {
      HStack(spacing: em * 0.4) {
        (isOn ? PenStroke.stop : .play)
          .drawn(with: .red, width: em * 0.06)
          .frame(width: em * 0.95, height: em)
        Hand(isOn ? "Stop" : "Listen", .red)
          .underlined(.red)
      }
      .padding(.bottom, em * 0.18)
      .frame(maxWidth: .infinity, minHeight: em * 2.5, alignment: .bottomLeading) // A finger needs more room than an eye
    }
    .buttonStyle(Pressed())
    .animation(.easeOut(duration: 0.2), value: isOn)
    .accessibilityLabel("\(isOn ? "Stop" : "Listen to") \(track.name)")
  }
}
