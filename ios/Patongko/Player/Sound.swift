import AVFoundation
import Observation

// Plays one episode from the internet. What it says about itself always comes from the player,
// so it's also true when the internet is slow or something else stopped the sound.
@Observable
final class Sound {
  enum State { case stopped, loading, playing }

  private(set) var state = State.stopped
  private(set) var hasFailed = false
  let player = AVPlayer()

  private var file: URL?
  @ObservationIgnored private var watching: [NSKeyValueObservation] = []

  init() {
    watching = [
      player.observe(\.timeControlStatus) { [weak self] _, _ in Task { @MainActor in self?.look() } },
      player.observe(\.currentItem?.status) { [weak self] _, _ in Task { @MainActor in self?.look() } },
    ]
  }

  func load(_ file: URL) {
    self.file = file
    player.replaceCurrentItem(with: AVPlayerItem(url: file))
  }

  func toggle() {
    guard state == .stopped else { return player.pause() }
    // A file that failed once stays broken, so get it again
    if hasFailed, let file { load(file) }
    player.play()
  }

  // The episode is over, so the next press starts it from the beginning
  func rewind() {
    player.pause()
    player.seek(to: .zero)
  }

  private func look() {
    hasFailed = player.currentItem?.status == .failed
    state = switch player.timeControlStatus {
    case .playing: .playing
    case .waitingToPlayAtSpecifiedRate where !hasFailed: .loading
    default: .stopped
    }
  }
}
