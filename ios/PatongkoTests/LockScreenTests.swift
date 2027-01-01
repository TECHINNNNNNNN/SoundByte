import Foundation
import MediaPlayer
import Testing
@testable import Patongko

struct LockScreenTests {
  private func label(_ key: String, of sound: Sound) -> Any? { sound.player.currentItem?.nowPlayingInfo?[key] }

  @Test func saysWhichEpisodeItIs() {
    let sound = Sound.quiet()
    sound.toggle(.test("News", made: Date(timeIntervalSinceNow: 0)))
    #expect(label(MPMediaItemPropertyTitle, of: sound) as? String == "News")
    #expect(label(MPMediaItemPropertyArtist, of: sound) as? String == Date.now.day())

    sound.toggle(.test("Your clip"))
    #expect(label(MPMediaItemPropertyTitle, of: sound) as? String == "Your clip")
    #expect(label(MPMediaItemPropertyArtist, of: sound) as? String == "Patongko")
  }

  // iOS doesn't ask on the main thread, and a closure that expects it there would crash the app
  @Test func givesThePictureOnAnyThread() async throws {
    let sound = Sound.quiet()
    sound.toggle(.test("News"))
    nonisolated(unsafe) let cover = try #require(label(MPMediaItemPropertyArtwork, of: sound) as? MPMediaItemArtwork)
    let size = await Task.detached { @Sendable in cover.image(at: CGSize(width: 300, height: 300))?.size }.value
    #expect(size == CGSize(width: 790, height: 790))
  }
}
