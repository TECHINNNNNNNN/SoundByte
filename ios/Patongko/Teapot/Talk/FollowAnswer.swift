import Foundation

// One line of an answer that's being written. First comes its id, then its words or the show it writes down, and at the
// end that it's done, or what went wrong.
struct Piece: Decodable {
  var id: Message.ID?
  var words: String?
  var draft: Draft? // All of it so far
  var isMakingPodcast: Bool?
  var done: Bool?
  var audioUrl: URL?
  var error: String?
}

// An answer that's still being written
struct Coming: Equatable {
  var message = Message(id: "", isMine: false)
  var isMakingPodcast = false
  var isCutOff = false

  // What it's doing while there are no new words to read
  var doing: String? {
    if isCutOff { return "The connection dropped. Getting the rest" }
    if isMakingPodcast { return "Making the podcast. This can take a minute" }
    return message.content.isEmpty && message.draft == nil ? "One moment" : nil
  }
}

// Follows an answer while it's being written, and gives back the whole one.
// If the connection drops, the server still finishes and saves it, so then this waits until `findSaved` has it.
@MainActor func followAnswer(
  _ lines: Server.Lines, pause: Duration = .seconds(3), findSaved: (Message.ID) async throws -> Message?,
  onChange: (Coming) -> Void
) async throws -> Message {
  var coming = Coming()

  do {
    for try await line in lines {
      let piece = try JSONDecoder().decode(Piece.self, from: line)
      if let error = piece.error { throw Server.Problem(errorDescription: error) }

      if let id = piece.id { coming.message = Message(id: id, isMine: false) }
      if let draft = piece.draft { coming.message.draft = draft }
      if piece.isMakingPodcast == true { coming.isMakingPodcast = true }
      if let words = piece.words {
        coming.message.content += words
        coming.isMakingPodcast = false
      }
      if piece.done == true {
        coming.message.clip = piece.audioUrl
        return coming.message
      }
      onChange(coming)
    }
  } catch let problem as Server.Problem {
    throw problem
  } catch {} // The connection dropped
  if coming.message.id.isEmpty { throw Server.Problem.noConnection } // Then the server never started

  coming.isCutOff = true
  onChange(coming)
  for _ in 1...40 { // Two minutes, enough for a podcast
    try await Task.sleep(for: pause)
    if let saved = try? await findSaved(coming.message.id) { return saved }
  }
  throw Server.Problem(errorDescription: "The connection dropped. Open this chat again to see if the answer is there.")
}
