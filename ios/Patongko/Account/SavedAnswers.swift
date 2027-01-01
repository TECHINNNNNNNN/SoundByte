import Foundation

// Something the server said, and when
struct SavedAnswer: Codable {
  let data: Data
  let time: Date
}

// Copies of the server's last answers, so the app has something to show before the next one comes.
// iOS may throw them away when the phone is full.
struct SavedAnswers {
  var folder = URL.cachesDirectory.appending(path: "answers")

  func read(_ path: String) -> SavedAnswer? {
    guard let copy = try? Data(contentsOf: file(path)) else { return nil }
    return try? JSONDecoder().decode(SavedAnswer.self, from: copy)
  }

  // Without a copy the app only has to wait for the server, so it's fine if this doesn't work
  func save(_ answer: Data, for path: String) {
    try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
    try? JSONEncoder().encode(SavedAnswer(data: answer, time: .now)).write(to: file(path), options: .atomic)
  }

  func forget(_ path: String) {
    try? FileManager.default.removeItem(at: file(path))
  }

  func clear() {
    try? FileManager.default.removeItem(at: folder)
  }

  private func file(_ path: String) -> URL {
    folder.appending(path: path.replacing("/", with: "_"))
  }
}
