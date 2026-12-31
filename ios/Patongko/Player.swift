import AVFoundation
import SwiftUI

// One button that plays the demo from the front page
struct Player: View {
  @State private var sound = Sound(Bundle.main.url(forResource: "show", withExtension: "mp3")!)

  var body: some View {
    Button(sound.isPlaying ? "Stop" : "Listen") {
      sound.toggle()
    }
    .font(.largeTitle)
    .onReceive(NotificationCenter.default.publisher(for: AVPlayerItem.didPlayToEndTimeNotification)) { _ in
      sound.rewind()
    }
  }
}
