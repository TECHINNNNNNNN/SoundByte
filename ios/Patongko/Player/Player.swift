import AVFoundation
import SwiftUI

// One button that plays the demo from the front page
struct Player: View {
  let logOut: () async -> Void

  @State private var sound = Sound(Bundle.main.url(forResource: "show", withExtension: "mp3")!)

  var body: some View {
    VStack(spacing: 40) {
      Button(sound.isPlaying ? "Stop" : "Listen") {
        sound.toggle()
      }
      .font(.largeTitle)

      Button("Log out") {
        Task { await logOut() }
      }
    }
    .onReceive(NotificationCenter.default.publisher(for: AVPlayerItem.didPlayToEndTimeNotification)) { _ in
      sound.rewind()
    }
  }
}
