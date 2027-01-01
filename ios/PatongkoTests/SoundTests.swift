import AVFoundation
import Testing
@testable import Patongko

struct SoundTests {
  private let show = Track.test("show")
  private let other = Track.test("other")

  @Test func startsStopsAndGoesOnWhereItWas() async throws {
    let sound = Sound.quiet()
    #expect(sound.playing == nil)

    sound.toggle(show)
    #expect(sound.playing == show)
    #expect(try await soon { sound.place > 0.5 })

    sound.toggle(show)
    #expect(sound.playing == nil)
    try await Task.sleep(for: .milliseconds(200)) // It takes a moment to really stop
    let stopped = sound.place
    try await Task.sleep(for: .milliseconds(500))
    #expect(sound.place == stopped)

    sound.toggle(show)
    #expect(sound.place >= stopped)
    #expect(try await soon { sound.place > stopped })
  }

  @Test func goesOnWithTheLastOneAndWhatComesAfterIt() async throws {
    let sound = Sound.quiet()
    sound.resume()
    #expect(sound.playing == nil) // There's nothing to go on with

    sound.toggle(show, then: [other])
    #expect(try await soon { sound.place > 0.5 })
    sound.stop()
    sound.resume()
    #expect(sound.playing == show && sound.place > 0.5)

    #expect(try await soon { sound.length > 0 })
    sound.seek(to: sound.length - 0.5)
    #expect(try await soon { sound.playing == other })
  }

  @Test func skipsButNeverPastTheEnds() async throws {
    let sound = Sound.quiet()
    sound.skip(15)
    #expect(sound.seconds == 0) // Nothing is on yet

    sound.toggle(show)
    #expect(try await soon { sound.length > 0 })
    sound.stop()
    sound.seek(to: 1)
    sound.skip(0.5)
    #expect(sound.seconds == 1.5)
    sound.skip(-15)
    #expect(sound.seconds == 0)
    sound.skip(10_000)
    #expect(sound.seconds == sound.length)
  }

  @Test func anotherEpisodeTakesOver() async throws {
    let sound = Sound.quiet()
    sound.toggle(show)
    #expect(try await soon { sound.place > 0.5 })

    sound.toggle(other)
    #expect(sound.playing == other)
    #expect(sound.place < 0.5)
  }

  @Test func noticesWhenSomethingElseStopsTheSound() async throws {
    let sound = Sound.quiet()
    sound.toggle(show)
    #expect(try await soon { sound.place > 0 })

    sound.player.pause()
    #expect(try await soon { sound.playing == nil })
  }

  @Test func afterTheEndItStartsFromTheBeginning() async throws {
    let sound = Sound.quiet()
    sound.toggle(show)
    #expect(try await soon { sound.place > 0 })

    let length = try await sound.player.currentItem!.asset.load(.duration)
    await sound.player.seek(to: length - CMTime(value: 1, timescale: 2))
    #expect(try await soon { sound.playing == nil && sound.place == 0 })
  }

  @Test func theNextOneStartsWhenOneEnds() async throws {
    let sound = Sound.quiet()
    sound.toggle(show, then: [other])
    #expect(try await soon { sound.length > 0 && sound.seconds > 0 })

    sound.seek(to: sound.length - 0.5)
    #expect(sound.seconds == sound.length - 0.5)
    #expect(try await soon { sound.playing == other })
    sound.seek(to: 1)
    #expect(try await soon { sound.length > 0 && sound.place >= 1 })

    await sound.player.seek(to: CMTime(seconds: sound.length - 0.5, preferredTimescale: 600))
    #expect(try await soon { sound.playing == nil }) // That was the last one
  }

  @Test func whatTheyThrowAwayStopsAndDoesNotComeUpNext() async throws {
    let sound = Sound.quiet()
    sound.toggle(show, then: [other])
    #expect(try await soon { sound.length > 0 && sound.seconds > 0 })

    sound.forget { $0 == other }
    #expect(sound.playing == show) // That was another one
    sound.seek(to: sound.length - 0.5)
    #expect(try await soon { sound.playing == nil })

    sound.toggle(show)
    sound.forget { $0 == show }
    #expect(sound.playing == nil && sound.track == nil && sound.failed == nil && sound.length == 0)
    sound.toggle(other)
    #expect(try await soon { sound.playing == other && sound.place > 0 })
  }

  @Test func aBrokenFileSaysSoAndCanBeTriedAgain() async throws {
    let file = URL.temporaryDirectory.appending(path: "\(UUID()).mp3")
    let broken = Track(id: "broken", from: "b", name: "Broken", made: nil, file: file)
    let sound = Sound.quiet()
    sound.toggle(broken)
    #expect(try await soon { sound.failed == broken && sound.playing == nil })

    try FileManager.default.copyItem(at: show.file, to: file)
    defer { try? FileManager.default.removeItem(at: file) }
    sound.toggle(broken)
    #expect(try await soon { sound.playing == broken && sound.failed == nil && sound.place > 0 })
  }

  @Test func itMayPlayWithThePhoneLocked() {
    _ = Sound.quiet()
    #expect(AVAudioSession.sharedInstance().category == .playback)
    #expect(AVAudioSession.sharedInstance().mode == .spokenAudio)
    #expect(Bundle.main.object(forInfoDictionaryKey: "UIBackgroundModes") as? [String] == ["audio"])
  }
}
