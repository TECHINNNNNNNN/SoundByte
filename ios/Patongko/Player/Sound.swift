import AVFoundation
import Observation

// Plays one show. The button redraws by itself when isPlaying changes.
@Observable
final class Sound {
  private(set) var isPlaying = false
  let player: AVPlayer

  init(_ file: URL) {
    player = AVPlayer(url: file)
  }

  func toggle() {
    if isPlaying {
      player.pause()
    } else {
      player.play()
    }
    isPlaying.toggle()
  }

  // The show is over, so the next press starts it from the beginning
  func rewind() {
    player.pause()
    player.seek(to: .zero)
    isPlaying = false
  }
}
