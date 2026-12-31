import AVFoundation
import Combine
import Observation

// Plays one episode at a time from the internet. Stop and start it again, and it goes on where it was.
// What it says about itself always comes from the player, so it's also true when something else stopped the sound.
@Observable
final class Sound {
  private(set) var playing: Track? // Also while it's still loading
  private(set) var hasFailed = false
  let player = AVPlayer()

  private var track: Track? // The last one they put on
  @ObservationIgnored private var watching: [NSKeyValueObservation] = []
  @ObservationIgnored private var ending: AnyCancellable?

  init() {
    watching = [
      player.observe(\.timeControlStatus) { [weak self] _, _ in Task { @MainActor in self?.look() } },
      player.observe(\.currentItem?.status) { [weak self] _, _ in Task { @MainActor in self?.look() } },
    ]
    // The episode is over, so the next press starts it from the beginning
    ending = NotificationCenter.default.publisher(for: AVPlayerItem.didPlayToEndTimeNotification)
      .receive(on: DispatchQueue.main)
      .sink { [weak self] end in
        guard let self, end.object as? AVPlayerItem === player.currentItem else { return }
        stop()
        player.seek(to: .zero)
      }
  }

  func toggle(_ next: Track) {
    if playing == next { return stop() }
    // A file that failed once stays broken, so get it again
    if track != next || hasFailed {
      player.replaceCurrentItem(with: AVPlayerItem(url: next.file))
    }
    track = next
    player.play()
    look()
  }

  func stop() {
    player.pause()
    look()
  }

  private func look() {
    hasFailed = player.currentItem?.status == .failed
    playing = hasFailed || player.timeControlStatus == .paused ? nil : track
  }
}
