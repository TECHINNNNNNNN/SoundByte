import AVFoundation
import Testing
@testable import Patongko

private final class ThisBundle {}

struct SoundTests {
  private let show = Track(
    id: "show", from: "s", name: "Show",
    file: Bundle(for: ThisBundle.self).url(forResource: "show", withExtension: "mp3")!
  )
  private var other: Track { Track(id: "other", from: "o", name: "Other", file: show.file) }

  private func quietSound() -> Sound {
    let sound = Sound()
    sound.player.isMuted = true
    return sound
  }

  private func place(of sound: Sound) -> Double { sound.player.currentTime().seconds }

  // Gives something up to 10 seconds to become true
  private func soon(_ isTrue: () -> Bool) async throws -> Bool {
    for _ in 1...100 where !isTrue() {
      try await Task.sleep(for: .milliseconds(100))
    }
    return isTrue()
  }

  @Test func startsStopsAndGoesOnWhereItWas() async throws {
    let sound = quietSound()
    #expect(sound.playing == nil)

    sound.toggle(show)
    #expect(sound.playing == show)
    #expect(try await soon { place(of: sound) > 0.5 })

    sound.toggle(show)
    #expect(sound.playing == nil)
    try await Task.sleep(for: .milliseconds(200)) // It takes a moment to really stop
    let stopped = place(of: sound)
    try await Task.sleep(for: .milliseconds(500))
    #expect(place(of: sound) == stopped)

    sound.toggle(show)
    #expect(place(of: sound) >= stopped)
    #expect(try await soon { place(of: sound) > stopped })
  }

  @Test func anotherEpisodeTakesOver() async throws {
    let sound = quietSound()
    sound.toggle(show)
    #expect(try await soon { place(of: sound) > 0.5 })

    sound.toggle(other)
    #expect(sound.playing == other)
    #expect(place(of: sound) < 0.5)
  }

  @Test func noticesWhenSomethingElseStopsTheSound() async throws {
    let sound = quietSound()
    sound.toggle(show)
    #expect(try await soon { place(of: sound) > 0 })

    sound.player.pause()
    #expect(try await soon { sound.playing == nil })
  }

  @Test func afterTheEndItStartsFromTheBeginning() async throws {
    let sound = quietSound()
    sound.toggle(show)
    #expect(try await soon { place(of: sound) > 0 })

    let length = try await sound.player.currentItem!.asset.load(.duration)
    await sound.player.seek(to: length - CMTime(value: 1, timescale: 2))
    #expect(try await soon { sound.playing == nil && place(of: sound) == 0 })
  }

  @Test func theNextOneStartsWhenOneEnds() async throws {
    let sound = quietSound()
    sound.toggle(show, then: [other])
    #expect(try await soon { sound.length > 0 && sound.seconds > 0 })

    sound.seek(to: sound.length - 0.5)
    #expect(sound.seconds == sound.length - 0.5)
    #expect(try await soon { sound.playing == other })
    sound.seek(to: 1)
    #expect(try await soon { sound.length > 0 && place(of: sound) >= 1 })

    await sound.player.seek(to: CMTime(seconds: sound.length - 0.5, preferredTimescale: 600))
    #expect(try await soon { sound.playing == nil }) // That was the last one
  }

  @Test func whatTheyThrowAwayStopsAndDoesNotComeUpNext() async throws {
    let sound = quietSound()
    sound.toggle(show, then: [other])
    #expect(try await soon { sound.length > 0 && sound.seconds > 0 })

    sound.forget { $0.from == "o" }
    #expect(sound.playing == show) // That was another one
    sound.seek(to: sound.length - 0.5)
    #expect(try await soon { sound.playing == nil })

    sound.toggle(show)
    sound.forget { $0.id == "show" }
    #expect(sound.playing == nil && sound.track == nil && sound.failed == nil && sound.length == 0)
    sound.toggle(other)
    #expect(try await soon { sound.playing == other && place(of: sound) > 0 })
  }

  @Test func aBrokenFileSaysSoAndCanBeTriedAgain() async throws {
    let file = URL.temporaryDirectory.appending(path: "\(UUID()).mp3")
    let broken = Track(id: "broken", from: "b", name: "Broken", file: file)
    let sound = quietSound()
    sound.toggle(broken)
    #expect(try await soon { sound.failed == broken && sound.playing == nil })

    try FileManager.default.copyItem(at: show.file, to: file)
    defer { try? FileManager.default.removeItem(at: file) }
    sound.toggle(broken)
    #expect(try await soon { sound.playing == broken && sound.failed == nil && place(of: sound) > 0 })
  }

  @Test func itMayPlayWithThePhoneLocked() {
    _ = quietSound()
    #expect(AVAudioSession.sharedInstance().category == .playback)
    #expect(Bundle.main.object(forInfoDictionaryKey: "UIBackgroundModes") as? [String] == ["audio"])
  }
}
