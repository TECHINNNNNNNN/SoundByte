import AVFoundation
import Testing
@testable import Patongko

private final class ThisBundle {}

struct SoundTests {
  private let show = Bundle(for: ThisBundle.self).url(forResource: "show", withExtension: "mp3")!

  private func quietSound(_ file: URL) -> Sound {
    let sound = Sound()
    sound.player.isMuted = true
    sound.load(file)
    return sound
  }

  // Gives something up to 10 seconds to become true
  private func soon(_ isTrue: () -> Bool) async throws -> Bool {
    for _ in 1...100 where !isTrue() {
      try await Task.sleep(for: .milliseconds(100))
    }
    return isTrue()
  }

  @Test func theButtonStartsAndStopsTheSound() async throws {
    let sound = quietSound(show)
    #expect(sound.state == .stopped)

    sound.toggle()
    #expect(try await soon { sound.state == .playing && sound.player.currentTime().seconds > 0 })

    sound.toggle()
    #expect(try await soon { sound.state == .stopped })
    try await Task.sleep(for: .milliseconds(200)) // it takes a moment to really stop
    let place = sound.player.currentTime()
    try await Task.sleep(for: .milliseconds(500))
    #expect(sound.player.currentTime() == place)
  }

  @Test func theButtonNoticesWhenSomethingElseStopsTheSound() async throws {
    let sound = quietSound(show)
    sound.toggle()
    #expect(try await soon { sound.state == .playing })

    sound.player.pause()
    #expect(try await soon { sound.state == .stopped })
  }

  @Test func afterTheEndItStartsFromTheBeginning() async throws {
    let sound = quietSound(show)
    sound.toggle()
    #expect(try await soon { sound.player.currentTime().seconds > 0 })

    sound.rewind()
    #expect(try await soon { sound.state == .stopped && sound.player.currentTime().seconds == 0 })
  }

  @Test func aBrokenFileSaysSoAndCanBeTriedAgain() async throws {
    let file = URL.temporaryDirectory.appending(path: "\(UUID()).mp3")
    let sound = quietSound(file)
    sound.toggle()
    #expect(try await soon { sound.hasFailed && sound.state == .stopped })

    try FileManager.default.copyItem(at: show, to: file)
    defer { try? FileManager.default.removeItem(at: file) }
    sound.toggle()
    #expect(try await soon { sound.state == .playing && !sound.hasFailed })
  }
}
