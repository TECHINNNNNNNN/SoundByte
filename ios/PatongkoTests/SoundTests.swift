import Foundation
import Testing
@testable import Patongko

struct SoundTests {
  private func quietSound() -> Sound {
    let sound = Sound(Bundle.main.url(forResource: "show", withExtension: "mp3")!)
    sound.player.isMuted = true
    return sound
  }

  // Gives the sound up to 10 seconds to really start
  private func started(_ sound: Sound) async throws -> Bool {
    for _ in 1...100 where sound.player.currentTime().seconds == 0 {
      try await Task.sleep(for: .milliseconds(100))
    }
    return sound.player.currentTime().seconds > 0
  }

  @Test func theButtonStartsAndStopsTheSound() async throws {
    let sound = quietSound()
    sound.toggle()
    #expect(sound.isPlaying)
    #expect(try await started(sound))

    sound.toggle()
    try await Task.sleep(for: .milliseconds(200)) // it takes a moment to really stop
    let place = sound.player.currentTime()
    try await Task.sleep(for: .milliseconds(500))
    #expect(!sound.isPlaying)
    #expect(sound.player.currentTime() == place)
  }

  @Test func afterTheEndItStartsFromTheBeginning() async throws {
    let sound = quietSound()
    sound.toggle()
    #expect(try await started(sound))

    sound.rewind()
    try await Task.sleep(for: .milliseconds(500))
    #expect(!sound.isPlaying)
    #expect(sound.player.currentTime().seconds == 0)
  }
}
