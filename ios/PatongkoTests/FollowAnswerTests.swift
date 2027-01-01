import Foundation
import Testing
@testable import Patongko

@MainActor struct FollowAnswerTests {
  private struct Dropped: Error {}

  private func server(says lines: String..., thenBreaks: Bool = false) -> Server.Lines {
    Server.Lines { stream in
      for line in lines { stream.yield(Data(line.utf8)) }
      stream.finish(throwing: thenBreaks ? Dropped() : nil)
    }
  }

  private func neverLook(_ id: Message.ID) -> Message? {
    Issue.record("looked for an answer that will never come")
    return nil
  }

  @Test func showsTheWordsAsTheyComeAndGivesBackTheWholeAnswer() async throws {
    var seen: [String] = []
    let lines = server(
      says: #"{"id":"a"}"#, #"{"words":"Not "}"#, #"{"words":"much."}"#, #"{"done":true,"audioUrl":null}"#
    )
    let answer = try await followAnswer(lines, findSaved: neverLook) { seen.append($0.message.content) }
    #expect(answer == Message(id: "a", isMine: false, content: "Not much."))
    #expect(seen == ["", "Not ", "Not much."])
  }

  @Test func saysItWhileAPodcastIsBeingMade() async throws {
    var seen: [String?] = []
    let lines = server(
      says: #"{"id":"a"}"#, #"{"isMakingPodcast":true}"#, #"{"words":"Here it is."}"#,
      #"{"done":true,"audioUrl":"https://test.example/x.mp3"}"#
    )
    let answer = try await followAnswer(lines, findSaved: neverLook) { seen.append($0.doing) }
    #expect(answer.clip?.lastPathComponent == "x.mp3")
    #expect(seen == ["One moment", "Making the podcast. This can take a minute", nil])
  }

  @Test func readsAShowWhileItIsBeingWritten() async throws {
    let lines = server(
      says: #"{"id":"a"}"#, #"{"draft":{"title":"Serie A"}}"#,
      #"{"draft":{"title":"Serie A","frequency":"weekly","weekday":null,"time":null}}"#, #"{"done":true}"#
    )
    var seen: [Draft?] = []
    let answer = try await followAnswer(lines, findSaved: neverLook) { seen.append($0.message.draft) }
    #expect(seen == [nil, .new(Written(title: "Serie A")), answer.draft])
    #expect(answer.draft == .new(Written(title: "Serie A", frequency: "weekly", weekday: "", time: "")))
  }

  @Test(arguments: [true, false])
  func getsTheSavedAnswerWhenTheConnectionDrops(breaks: Bool) async throws {
    let saved = Message(id: "a", isMine: false, content: "All of it.")
    var tries = 0
    var last: Coming?
    let answer = try await followAnswer(
      server(says: #"{"id":"a"}"#, #"{"words":"All "}"#, thenBreaks: breaks), pause: .milliseconds(1)
    ) { id in
      tries += 1
      if tries == 1 { throw Dropped() } // Still offline
      return tries == 3 && id == "a" ? saved : nil
    } onChange: { last = $0 }
    #expect(answer == saved && last?.isCutOff == true && last?.message.content == "All ")
  }

  @Test func givesUpWhenItNeverGetsSaved() async {
    await #expect(throws: Server.Problem.self) {
      try await followAnswer(server(says: #"{"id":"a"}"#), pause: .zero, findSaved: { _ in nil }, onChange: { _ in })
    }
  }

  @Test func doesNotWaitWhenTheServerSaysItFailedOrNeverStarted() async {
    let failed = await #expect(throws: Server.Problem.self) {
      try await followAnswer(server(says: #"{"id":"a"}"#, #"{"error":"No."}"#), findSaved: neverLook) { _ in }
    }
    #expect(failed?.localizedDescription == "No.")
    await #expect(throws: Server.Problem.self) {
      try await followAnswer(server(thenBreaks: true), findSaved: neverLook) { _ in }
    }
  }
}
