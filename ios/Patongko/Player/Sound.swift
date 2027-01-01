import AVFoundation
import Combine
import Observation

// Plays one episode at a time from the internet. Stop and start it again, and it goes on where it was.
// What it says about itself always comes from the player, so it's also true when something else stopped the sound.
@Observable
final class Sound {
  private(set) var playing: Track? // Also while it's still loading
  private(set) var failed: Track? // The one that won't play
  private(set) var track: Track? // The last one they put on
  private(set) var seconds = 0.0 // How far it is
  private(set) var length = 0.0 // Or 0 while we don't know yet
  let player = AVPlayer()

  @ObservationIgnored private var upNext: [Track] = []
  @ObservationIgnored private var watching: [NSKeyValueObservation] = []
  @ObservationIgnored private var ending: AnyCancellable?
  @ObservationIgnored private var lockScreen: LockScreen?
  @ObservationIgnored private var interruption: Interruption?

  init() {
    // Keeps playing with the phone locked or on silent. Info.plist has the other half.
    // Spoken audio waits while a map gives directions, instead of talking through it.
    try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .spokenAudio)
    lockScreen = LockScreen(for: self)
    interruption = Interruption(of: self)

    watching = [
      player.observe(\.timeControlStatus) { [weak self] _, _ in Task { @MainActor in self?.look() } },
      player.observe(\.currentItem?.status) { [weak self] _, _ in Task { @MainActor in self?.look() } },
    ]
    _ = player.addPeriodicTimeObserver(forInterval: CMTime(value: 1, timescale: 4), queue: .main) { [weak self] _ in
      MainActor.assumeIsolated { self?.readClock() }
    }
    ending = NotificationCenter.default.publisher(for: AVPlayerItem.didPlayToEndTimeNotification)
      .receive(on: DispatchQueue.main)
      .sink { [weak self] end in
        guard let self, end.object as? AVPlayerItem === player.currentItem else { return }
        if let next = upNext.first { return start(next, then: Array(upNext.dropFirst())) }
        stop()
        seek(to: 0) // So the next press starts it from the beginning
      }
  }

  // `after` plays by itself once this one ends
  func toggle(_ next: Track, then after: [Track] = []) {
    playing == next ? stop() : start(next, then: after)
  }

  func stop() {
    player.pause()
    look()
  }

  // Goes on with what they last put on
  func resume() {
    guard playing == nil, let track else { return }
    start(track, then: upNext)
  }

  // They threw these away, so they stop and don't come up next either
  func forget(_ isGone: (Track) -> Bool) {
    upNext.removeAll(where: isGone)
    guard let track, isGone(track) else { return }
    player.pause()
    player.replaceCurrentItem(with: nil)
    self.track = nil
    (seconds, length) = (0, 0)
    look()
  }

  func seek(to seconds: Double) {
    self.seconds = seconds // Right away, so the line doesn't jump back while the player looks for the place
    player.seek(to: CMTime(seconds: seconds, preferredTimescale: 600)) { [weak self] _ in
      Task { @MainActor in self?.readClock() }
    }
  }

  // Forward, or back with a minus
  func skip(_ howFar: Double) {
    guard length > 0 else { return }
    seek(to: min(length, max(0, seconds + howFar)))
  }

  private func start(_ next: Track, then after: [Track]) {
    // A file that failed once stays broken, so get it again
    if track != next || failed != nil {
      let item = AVPlayerItem(url: next.file)
      lockScreen?.show(next, on: item)
      player.replaceCurrentItem(with: item)
      (seconds, length) = (0, 0)
    }
    (track, upNext) = (next, after)
    player.play()
    look()
  }

  private func look() {
    failed = player.currentItem?.status == .failed ? track : nil
    playing = failed != nil || player.timeControlStatus == .paused ? nil : track
  }

  private func readClock() {
    guard let item = player.currentItem, item.duration.isNumeric else { return }
    (seconds, length) = (item.currentTime().seconds, item.duration.seconds)
  }
}
