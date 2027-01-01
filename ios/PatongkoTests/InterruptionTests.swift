import AVFoundation
import Testing
@testable import Patongko

// Sends the same news that iOS sends around a call. All tests get each other's, so one at a time.
@Suite(.serialized)
struct InterruptionTests {
  // A sound that was on and just stopped, with the player's own news about that already out
  private func stoppedSound() async throws -> Sound {
    let sound = Sound.quiet()
    sound.toggle(.test("News"))
    #expect(try await soon { sound.place > 0 })
    sound.player.pause()
    #expect(try await soon { sound.playing == nil })
    try await Task.sleep(for: .milliseconds(200))
    return sound
  }

  private func theCallStopped(_ sound: Sound) {
    NotificationCenter.default.post(
      name: AVPlayer.rateDidChangeNotification, object: sound.player,
      userInfo: [AVPlayer.rateDidChangeReasonKey: AVPlayer.RateDidChangeReason.audioSessionInterrupted]
    )
  }

  private func begins(_ reason: AVAudioSession.InterruptionReason = .default) {
    NotificationCenter.default.post(name: AVAudioSession.interruptionNotification, object: nil, userInfo: [
      AVAudioSessionInterruptionTypeKey: AVAudioSession.InterruptionType.began.rawValue,
      AVAudioSessionInterruptionReasonKey: reason.rawValue,
    ])
  }

  private func ends(_ advice: AVAudioSession.InterruptionOptions = .shouldResume) async throws {
    NotificationCenter.default.post(name: AVAudioSession.interruptionNotification, object: nil, userInfo: [
      AVAudioSessionInterruptionTypeKey: AVAudioSession.InterruptionType.ended.rawValue,
      AVAudioSessionInterruptionOptionKey: advice.rawValue,
    ])
    try await Task.sleep(for: .milliseconds(300))
  }

  @Test func goesOnAfterACall() async throws {
    let sound = try await stoppedSound()
    let place = sound.place
    begins()
    theCallStopped(sound)
    try await ends()
    #expect(sound.playing?.name == "News")
    #expect(sound.place >= place)
  }

  @Test func staysQuietWhenIOSSaysSo() async throws {
    let sound = try await stoppedSound()
    begins()
    theCallStopped(sound)
    try await ends([])
    #expect(sound.playing == nil)
  }

  @Test func staysQuietAfterAPause() async throws {
    let sound = try await stoppedSound()
    begins()
    try await ends()
    #expect(sound.playing == nil)
  }

  @Test(arguments: [true, false])
  func staysQuietWhenTheHeadphonesCameOut(newsComesFirst: Bool) async throws {
    let sound = try await stoppedSound()
    if newsComesFirst { begins(.routeDisconnected) }
    theCallStopped(sound)
    if !newsComesFirst { begins(.routeDisconnected) }
    try await ends()
    begins() // And a call after that doesn't put it on out loud either
    try await ends()
    #expect(sound.playing == nil)
  }

  @Test func aCallCanStopItAgainAfterTheHeadphonesCameOut() async throws {
    let sound = try await stoppedSound()
    begins(.routeDisconnected)
    theCallStopped(sound)
    try await Task.sleep(for: .milliseconds(200))

    sound.resume() // They pressed Listen
    #expect(try await soon { sound.player.timeControlStatus == .playing })
    sound.player.pause()
    try await Task.sleep(for: .milliseconds(200))
    begins()
    theCallStopped(sound)
    try await ends()
    #expect(sound.playing?.name == "News")
  }
}
