import SwiftUI

// One line of the list: the day in pencil and what you can press in red, like dishes and prices on an old menu
struct EpisodeRow: View {
  static let height: CGFloat = 44 // Enough for a finger

  enum Does { case play, throwAway, ask }

  let day: EpisodeDay
  let track: Track
  let sound: Sound
  let does: Does
  let press: () -> Void
  let answer: (_ isSure: Bool) -> Void

  @Environment(\.em) private var em

  var body: some View {
    let isOn = sound.playing == track

    VStack(spacing: 0) {
      Button(action: press) {
        HStack(spacing: em * 0.45) {
          Hand(day.name, .pencil)
          if isOn, does == .play {
            Clock(sound: sound, withLength: false)
              .padding(.leading, em * 0.5)
          }
          Spacer(minLength: 0)
          switch does {
          case .play: playMark(isOn: isOn)
          case .throwAway: Hand("Throw away", .red).underlined(.red)
          case .ask: EmptyView()
          }
        }
        .frame(height: Self.height)
      }
      .buttonStyle(Pressed())
      .accessibilityLabel(label(isOn: isOn))
      .disabled(does == .ask)
      // Only the end of the line changes, so you still see which day it is
      .overlay(alignment: .trailing) {
        if does == .ask { question }
      }
      if isOn || sound.failed == track { PlayLine(track: track, sound: sound) }
    }
    .animation(.easeOut(duration: 0.2), value: isOn)
    .animation(.easeOut(duration: 0.2), value: does)
  }

  @ViewBuilder private func playMark(isOn: Bool) -> some View {
    (isOn ? PenStroke.stop : .play)
      .drawn(with: .red, width: em * 0.08)
      .frame(width: em * 0.9, height: em * 0.95)
    Hand(isOn ? "Stop" : "Listen", .red)
      .underlined(.red)
      .frame(width: em * 2.9, alignment: .leading) // The same for both words, so nothing moves
  }

  private var question: some View {
    HStack(spacing: em * 0.3) {
      Hand("Sure?", .name)
      Answer(words: "Yes") { answer(true) }
        .accessibilityLabel("Yes, throw it away")
      Answer(words: "No") { answer(false) }
        .accessibilityLabel("No, keep it")
    }
    .transition(.opacity)
    .onAppear { AccessibilityNotification.Announcement("Throw it away?").post() }
  }

  private func label(isOn: Bool) -> String {
    let what = does != .play ? "Throw away" : isOn ? "Stop" : "Listen to"
    return "\(what) \(track.name), \(day.episode.createdAt.day())"
  }
}
