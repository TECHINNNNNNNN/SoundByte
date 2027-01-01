import AVFoundation
@testable import Patongko

private final class ThisBundle {}

extension Sound {
  static func quiet() -> Sound {
    let sound = Sound()
    sound.player.isMuted = true
    return sound
  }

  var place: Double { player.currentTime().seconds }
}

extension Track {
  static func test(_ id: String, made: Date? = nil) -> Track {
    let file = Bundle(for: ThisBundle.self).url(forResource: "show", withExtension: "mp3")!
    return Track(id: id, from: "from \(id)", name: id, made: made, file: file)
  }
}

// Gives something up to 10 seconds to become true
func soon(_ isTrue: () -> Bool) async throws -> Bool {
  for _ in 1...100 where !isTrue() {
    try await Task.sleep(for: .milliseconds(100))
  }
  return isTrue()
}
