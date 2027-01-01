import Foundation

// Something to play
struct Track: Equatable {
  let id: String
  let from: String // The id of the show or the chat it belongs to
  let name: String
  let made: Date? // Nil for a clip from the teapot
  let file: URL
}
