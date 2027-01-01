import Foundation
import Observation

// Your chats with the teapot. They live on the table, so an answer keeps coming when you put the paper away.
@Observable
final class Talks {
  static let podcast = "Make it a podcast" // What the button says for them
  static let longest = 1000 // Letters in a question

  var question = "" // What they're writing on the first paper. Also kept when they put that away.
  private(set) var earlier: [Talk] = [] // The last one they used comes first
  private var opened: [Talk.ID: Talk] = [:]
  private(set) var coming: [Talk.ID: Coming] = [:] // The answers that are being written
  private(set) var trouble: [Talk.ID: String] = [:]

  private let ask: Server.Ask
  private let lastAnswer: (_ path: String) -> SavedAnswer?
  private let send: Server.Send
  private let listen: Server.Listen

  // Starts with the chats the server sent the last time
  init(
    ask: @escaping Server.Ask, lastAnswer: @escaping (_ path: String) -> SavedAnswer? = { _ in nil },
    send: @escaping Server.Send, listen: @escaping Server.Listen
  ) {
    self.ask = ask
    self.lastAnswer = lastAnswer
    self.send = send
    self.listen = listen
    earlier = lastAnswer(Self.list).flatMap { try? Self.used(in: $0.data) } ?? []
  }

  // Nil until we have it
  subscript(id: Talk.ID) -> Talk? { opened[id] }

  func lookBack() async throws {
    earlier = try Self.used(in: await ask(Self.list))
  }

  // Shows the copy on the phone until the server has answered
  func open(_ id: Talk.ID) async {
    if opened[id] == nil {
      opened[id] = lastAnswer(Self.path(id)).flatMap { try? JSONDecoder.server.decode(Talk.self, from: $0.data) }
    }
    if coming[id] != nil { return }
    trouble[id] = nil
    do {
      let latest = try await get(id)
      if coming[id] == nil { opened[id] = latest.keeping(opened[id]?.unanswered) } // Or they just asked something
    } catch {
      if (error as? Server.Problem)?.isNo == true { opened[id] = nil } // They threw it away on the website
      if opened[id] == nil { trouble[id] = error.localizedDescription }
    }
  }

  // Starts a new chat, and gives back its id as soon as there is one
  func start(with question: String) async throws -> Talk.ID {
    let title = question.asLine(atMost: 80) // The server has room for more, but it's only a name
    let answer = try await send(.post, Self.list, ["title": title], Server.patience)
    let talk = try JSONDecoder.server.decode(Talk.self, from: answer)
    opened[talk.id] = talk
    say(question, in: talk.id)
    return talk.id
  }

  // Asks something in a chat. A podcast costs money, so the server only makes one when they pressed the button for it.
  func say(_ words: String, in id: Talk.ID, wantsPodcast: Bool = false) {
    if coming[id] != nil { return }
    trouble[id] = nil
    coming[id] = Coming()
    // When it didn't work, they can ask the same again. It's still on the paper then.
    if opened[id]?.unanswered?.content != words {
      opened[id]?.messages.append(Message(id: UUID().uuidString, isMine: true, content: words))
    }

    Task {
      do {
        let question = Question(conversationId: id, message: words, wantsPodcast: wantsPodcast)
        // Recording takes a minute or two, and the server has nothing to say meanwhile
        let lines = try await listen("/api/ai/answer", question, wantsPodcast ? 180 : Server.patience)
        let answer = try await followAnswer(lines) { [self] answer in
          try await get(id).messages.first { $0.id == answer }
        } onChange: { coming[id] = $0 }
        opened[id]?.messages.append(answer)
      } catch {
        trouble[id] = error.localizedDescription
      }
      coming[id] = nil
      try? await lookBack()
    }
  }

  func throwAway(_ id: Talk.ID) async throws {
    do {
      _ = try await send(.delete, Self.path(id), nil, Server.patience)
    } catch let problem as Server.Problem where problem.status == 404 {} // It was gone already
    earlier.removeAll { $0.id == id }
    opened[id] = nil
    Task { try? await lookBack() } // So the copy on the phone doesn't have it either
  }

  private struct Question: Encodable {
    let conversationId: Talk.ID
    let message: String
    let wantsPodcast: Bool
  }

  private static let list = "/api/conversations"
  private static func path(_ id: Talk.ID) -> String { "\(list)/\(id)" }

  private func get(_ id: Talk.ID) async throws -> Talk {
    try JSONDecoder.server.decode(Talk.self, from: await ask(Self.path(id)))
  }

  // Some were started and never used
  private static func used(in answer: Data) throws -> [Talk] {
    try JSONDecoder.server.decode([Talk].self, from: answer).filter { !$0.messages.isEmpty }
  }
}

extension Talk {
  // With the last question, if that one never got to the server
  fileprivate func keeping(_ question: Message?) -> Talk {
    guard let question, !messages.suffix(2).contains(where: { $0.isMine && $0.content == question.content }) else {
      return self
    }
    var talk = self
    talk.messages.append(question)
    return talk
  }
}
