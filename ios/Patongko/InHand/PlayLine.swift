import SwiftUI

// The line under an episode: how far it is, or that it won't play. Both take the same room, so the paper stays as it is.
struct PlayLine: View {
  let track: Track
  let sound: Sound

  @Environment(\.em) private var em

  var body: some View {
    ZStack(alignment: .leading) {
      if sound.failed == track {
        Hand("It won't play right now", .name, size: 0.9)
          .onAppear { AccessibilityNotification.Announcement("It won't play right now").post() }
      } else {
        Bar(track: track, sound: sound)
      }
    }
    .frame(height: em * 1.3)
  }
}

// A thin printed line, and over it a thicker one in ink up to where it is. Press it anywhere to go to that part.
private struct Bar: View {
  let track: Track
  let sound: Sound
  @State private var finger: Double? // Where it is on the line, from 0 to 1

  var body: some View {
    let (seconds, length) = sound.track == track ? (sound.seconds, sound.length) : (0, 0)
    let at = finger ?? (length > 0 ? min(1, seconds / length) : 0)

    GeometryReader { line in
      ZStack(alignment: .leading) {
        Color(hex: 0x41689F).frame(height: 1)
        Color(hex: 0x1F3F8F).frame(width: line.size.width * at, height: 3)
      }
      .frame(maxHeight: .infinity)
      .contentShape(Rectangle())
      .gesture(
        DragGesture(minimumDistance: 0)
          .onChanged { finger = min(1, max(0, $0.location.x / line.size.width)) }
          .onEnded { _ in
            if let finger { sound.seek(to: finger * length) }
            finger = nil
          },
        isEnabled: length > 0
      )
    }
    .accessibilityElement()
    .accessibilityLabel("Where it is")
    .accessibilityValue("\(seconds.minutes) of \(length.minutes)")
    .accessibilityAdjustableAction { way in
      if length > 0 { sound.seek(to: min(length, max(0, seconds + (way == .increment ? 15 : -15)))) }
    }
    .accessibilityHidden(length == 0)
  }
}

extension Double {
  // 65 seconds as "1:05"
  var minutes: String { "\(Int(self) / 60):\(String(format: "%02d", Int(self) % 60))" }
}
