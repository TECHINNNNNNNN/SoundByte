import Foundation
import Testing
@testable import Patongko

private let lost = Server.Problem(errorDescription: "Can't connect")

struct TalksTests {
  // A server with one chat. It writes an answer only as fast as we let it.
  private final class Pretend {
    var messages: [String] = []
    var isOffline = false
    var isGone = false
    var sent: [String] = []
    var answer: AsyncThrowingStream<Data, any Error>.Continuation?

    private var talk: String {
      #"{ "id": "t", "title": "Gold?", "createdAt": "2026-12-31T01:30:00.000Z", "messages": [\#(messages.joined(separator: ","))] }"#
    }

    func has(_ id: String, _ role: String, _ words: String) {
      messages.append(#"{ "id": "\#(id)", "role": "\#(role)", "content": "\#(words)" }"#)
    }

    func ask(_ path: String) throws -> Data {
      if isOffline { throw lost }
      if path == "/api/conversations" { return Data((isGone ? "[]" : "[\(talk)]").utf8) }
      if isGone { throw Server.Problem(status: 404, errorDescription: "This chat isn't here anymore.") }
      return Data(talk.utf8)
    }

    func send(_ method: Server.Method, _ path: String, _ body: (any Encodable)?, _ timeout: TimeInterval) throws -> Data {
      if isOffline { throw lost }
      sent.append("\(method.rawValue) \(path)")
      if method == .delete { isGone = true }
      return Data(talk.utf8)
    }

    func listen(_ path: String, _ body: any Encodable, _ timeout: TimeInterval) throws -> Server.Lines {
      if isOffline { throw lost }
      let (lines, answer) = Server.Lines.makeStream()
      self.answer = answer
      sent.append("\(String(decoding: try JSONEncoder().encode(body), as: UTF8.self)) \(Int(timeout))")
      return lines
    }

    func says(_ line: String) { answer?.yield(Data(line.utf8)) }
  }

  private func talks(_ server: Pretend, lastAnswer: @escaping (String) -> SavedAnswer? = { _ in nil }) -> Talks {
    Talks(ask: server.ask, lastAnswer: lastAnswer, send: server.send, listen: server.listen)
  }

  // Gives something up to 2 seconds to become true
  private func soon(_ isTrue: () -> Bool) async throws -> Bool {
    for _ in 1...200 where !isTrue() { try await Task.sleep(for: .milliseconds(10)) }
    return isTrue()
  }

  @Test func startsAChatAndWritesTheAnswerDownAsItComes() async throws {
    let server = Pretend()
    let talks = talks(server)
    let id = try await talks.start(with: "Gold?")
    #expect(talks[id]?.messages.map(\.content) == ["Gold?"] && talks.coming[id]?.doing == "One moment")

    #expect(try await soon { server.answer != nil })
    server.says(#"{"id":"a"}"#)
    server.says(#"{"words":"It "}"#)
    #expect(try await soon { talks.coming[id]?.message.content == "It " })
    server.has("q", "user", "Gold?")
    server.says(#"{"words":"fell."}"#)
    server.says(#"{"done":true}"#)
    #expect(try await soon { talks.coming[id] == nil })
    #expect(talks[id]?.messages.map(\.content) == ["Gold?", "It fell."])
    #expect(try await soon { talks.earlier.map(\.id) == ["t"] }) // And it's in the list
  }

  @Test func onlyTheButtonAsksForAPodcastAndThatGetsMoreTime() async throws {
    let server = Pretend()
    let talks = talks(server)
    await talks.open("t")
    talks.say("Gold?", in: "t")
    #expect(try await soon { server.sent.count == 1 })
    #expect(server.sent[0].contains(#""wantsPodcast":false"#) && server.sent[0].hasSuffix(" 20"))

    server.says(#"{"id":"a"}"#)
    server.says(#"{"done":true}"#)
    #expect(try await soon { talks.coming["t"] == nil })
    talks.say(Talks.podcast, in: "t", wantsPodcast: true)
    #expect(try await soon { server.sent.count == 2 })
    #expect(server.sent[1].contains(#""wantsPodcast":true"#) && server.sent[1].hasSuffix(" 180"))
  }

  @Test func aQuestionThatDidNotGetThereStaysAndCanBeAskedAgain() async throws {
    let server = Pretend()
    let talks = talks(server)
    await talks.open("t")
    server.isOffline = true
    talks.say("Gold?", in: "t")
    #expect(try await soon { talks.trouble["t"] == "Can't connect" })
    #expect(talks["t"]?.unanswered?.content == "Gold?" && talks.coming["t"] == nil)

    server.isOffline = false
    await talks.open("t") // Put away and picked up again. The server never heard of it.
    #expect(talks["t"]?.messages.map(\.content) == ["Gold?"] && talks.trouble["t"] == nil)

    talks.say("Gold?", in: "t")
    talks.say("Silver?", in: "t") // One at a time
    #expect(talks["t"]?.messages.count == 1)
  }

  @Test func theServersCopyWinsOnceItHasTheQuestion() async throws {
    let server = Pretend()
    let talks = talks(server)
    await talks.open("t")
    server.isOffline = true
    talks.say("Gold?", in: "t")
    #expect(try await soon { talks.trouble["t"] != nil })
    server.isOffline = false
    server.has("q", "user", "Gold?")
    server.has("a", "assistant", "It fell.")
    await talks.open("t")
    #expect(talks["t"]?.messages.map(\.id) == ["q", "a"])
  }

  @Test func withoutInternetItShowsTheLastCopy() async throws {
    let server = Pretend()
    server.has("q", "user", "Gold?")
    let saved = ["/api/conversations", "/api/conversations/t"].map { ($0, try! server.ask($0)) }
    server.isOffline = true
    let talks = talks(server) { path in
      saved.first { $0.0 == path }.map { SavedAnswer(data: $0.1, time: .now) }
    }
    #expect(talks.earlier.map(\.id) == ["t"])
    await talks.open("t")
    #expect(talks["t"]?.messages.count == 1 && talks.trouble["t"] == nil)
    await talks.open("other")
    #expect(talks["other"] == nil && talks.trouble["other"] == "Can't connect")
  }

  @Test func leavesOutChatsThatWereNeverUsed() async throws {
    let server = Pretend()
    let talks = talks(server)
    try await talks.lookBack()
    #expect(talks.earlier.isEmpty)
    server.has("q", "user", "Gold?")
    try await talks.lookBack()
    #expect(talks.earlier.count == 1)
  }

  @Test func throwingAwayAChatThatIsGoneAlreadyIsFine() async throws {
    let server = Pretend()
    server.has("q", "user", "Gold?")
    let talks = talks(server)
    try await talks.lookBack()
    await talks.open("t")
    server.isOffline = true
    await #expect(throws: Server.Problem.self) { try await talks.throwAway("t") }
    #expect(talks.earlier.count == 1)

    server.isOffline = false
    try await talks.throwAway("t")
    #expect(talks.earlier.isEmpty && talks["t"] == nil)
    await talks.open("t")
    #expect(talks.trouble["t"] == "This chat isn't here anymore.")
  }
}
