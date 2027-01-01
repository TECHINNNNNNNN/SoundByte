import Foundation

// A chat with the teapot, as the server sends it
struct Talk: Decodable, Identifiable {
  let id: String
  let title: String // The start of the first question
  let createdAt: Date
  var messages: [Message] // Only the newest one, when it comes in a list of chats
}

struct Message: Identifiable, Equatable {
  let id: String
  let isMine: Bool // What the person asked, and otherwise an answer
  var content = ""
  var clip: URL? // Its podcast
  var draft: Draft? // The show it wrote down. Then the paper shows that, and not the content.
}

extension Message: Decodable {
  private enum Key: String, CodingKey { case id, role, content, audioUrl, metadata, draft }

  init(from decoder: any Decoder) throws {
    let message = try decoder.container(keyedBy: Key.self)
    id = try message.decode(String.self, forKey: .id)
    isMine = try message.decode(String.self, forKey: .role) == "user"
    content = try message.decode(String.self, forKey: .content)
    clip = try? message.decode(URL.self, forKey: .audioUrl)
    // Old answers have other things in there, and most have nothing
    draft = try? message.nestedContainer(keyedBy: Key.self, forKey: .metadata).decode(Draft.self, forKey: .draft)
  }
}

extension Talk {
  // What it's called in the list. Old ones were all called "New Chat" with a date.
  func name(now: Date = .now) -> String {
    title.hasPrefix("New Chat ") ? "A chat from \(createdAt.day(now: now))" : title
  }

  // The first question, if the chat is named after it. The name only has the start of a long one.
  var firstQuestion: Message? {
    guard var first = messages.first, first.isMine else { return nil }
    first.content = first.content.trimmingCharacters(in: .whitespacesAndNewlines)
    // Not with hasPrefix, because the start can end in the middle of a Thai letter
    return first.content.utf16.starts(with: title.utf16) ? first : nil
  }

  // Asked, and there's no answer to it
  var unanswered: Message? {
    messages.last.flatMap { $0.isMine ? $0 : nil }
  }

  // The last answer, when it has words to read out. If a podcast didn't work, they can press for it again.
  var canBecomePodcast: Bool {
    let latest = messages.last { !$0.isMine || $0.content != Talks.podcast }
    return latest.map { !$0.isMine && $0.clip == nil && $0.draft == nil } ?? false
  }
}
