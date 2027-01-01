import AVFoundation
import Combine

// A phone call or Siri stops the sound. Once they're done it goes on by itself, but only if they're what stopped it.
// After a pause, or when the headphones came out, it stays quiet.
final class Interruption {
  private var didStopIt = false
  private var isUnplugged = false
  private var watching: Set<AnyCancellable> = []

  init(of sound: Sound) {
    let center = NotificationCenter.default

    center.publisher(for: AVPlayer.rateDidChangeNotification, object: sound.player)
      .receive(on: DispatchQueue.main)
      .sink { [weak self] change in
        let reason = change.userInfo?[AVPlayer.rateDidChangeReasonKey] as? AVPlayer.RateDidChangeReason
        self?.didStopIt = reason == .audioSessionInterrupted
        if reason != .audioSessionInterrupted { self?.isUnplugged = false } // Someone pressed something
      }
      .store(in: &watching)

    center.publisher(for: AVAudioSession.interruptionNotification)
      .receive(on: DispatchQueue.main)
      .sink { [weak self, weak sound] news in
        guard let self else { return }
        let unplugged = AVAudioSession.InterruptionReason.routeDisconnected.rawValue
        if news.number(AVAudioSessionInterruptionReasonKey) == unplugged { isUnplugged = true }
        // Only comes at the end of an interruption
        let advice = AVAudioSession.InterruptionOptions(rawValue: news.number(AVAudioSessionInterruptionOptionKey) ?? 0)
        if advice.contains(.shouldResume), didStopIt, !isUnplugged { sound?.resume() }
      }
      .store(in: &watching)
  }
}

private extension Notification {
  func number(_ key: String) -> UInt? { userInfo?[key] as? UInt }
}
