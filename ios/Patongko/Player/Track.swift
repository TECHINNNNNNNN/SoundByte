import Foundation

// Something to play
struct Track: Equatable {
  let id: String
  let show: Show.ID // The show it belongs to
  let name: String // Of that show
  let file: URL
}
