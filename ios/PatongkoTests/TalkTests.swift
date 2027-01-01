import Foundation
import Testing
@testable import Patongko

struct TalkTests {
  private func talk(_ title: String, _ messages: Message...) -> Talk {
    Talk(id: "t", title: title, createdAt: day(3), messages: messages)
  }
  private func day(_ number: Int) -> Date {
    Calendar(identifier: .gregorian).date(from: DateComponents(year: 2026, month: 12, day: number))!
  }
  private func asked(_ words: String) -> Message { Message(id: "a", isMine: true, content: words) }
  private func said(_ words: String) -> Message { Message(id: "b", isMine: false, content: words) }

  @Test func readsWhatTheServerSends() throws {
    let talk = try JSONDecoder.server.decode(Talk.self, from: Data("""
      { "id": "t", "title": "Serie A", "createdAt": "2026-12-31T01:30:00.000Z", "userId": "u", "messages": [
        { "id": "1", "role": "user", "content": "Serie A", "audioUrl": null, "metadata": null },
        { "id": "2", "role": "assistant", "content": "Here", "audioUrl": "https://test.example/a.mp3",
          "metadata": { "intent": "podcast" } },
        { "id": "3", "role": "assistant", "content": "Serie A", "audioUrl": null, "metadata": { "draft":
          { "title": "Serie A", "searchQuery": "Results", "mood": "news", "language": "thai", "hosts": "classic",
            "frequency": "daily", "weekday": null, "time": "07:00", "audioLength": 5 } } },
        { "id": "4", "role": "assistant", "content": "Shorter", "metadata":
          { "draft": { "showId": "s", "audioLength": 2 } } }
      ] }
      """.utf8))

    #expect(talk.messages.map(\.isMine) == [true, false, false, false])
    #expect(talk.messages[1].clip?.lastPathComponent == "a.mp3" && talk.messages[1].draft == nil)
    #expect(talk.messages[2].draft == .new(Written(
      title: "Serie A", searchQuery: "Results", mood: "news", language: "thai", hosts: "classic", frequency: "daily",
      weekday: "", time: "07:00", audioLength: 5
    )))
    #expect(talk.messages[3].draft == .change("s", Written(audioLength: 2)))
  }

  @Test func isNamedAfterItsQuestion() {
    let now = day(29)
    #expect(talk("ราคาทองวันนี้").name(now: now) == "ราคาทองวันนี้")
    #expect(talk("New Chat 12/3/2026 12:00 PM").name(now: now) == "A chat from Thu 3 Dec")
  }

  @Test func theTitleIsTheWholeQuestion() {
    let long = "Move the Thai football show to Sunday at 8:30, make it 2 minutes, and call it Football test"
    #expect(talk(String(long.prefix(80)), asked(long + " ")).firstQuestion?.content == long)
    // The website can cut it between a letter and its vowel
    let cut = String(decoding: Array("ราคาที่".utf16.prefix(5)), as: UTF16.self)
    #expect(talk(cut, asked("ราคาที่")).firstQuestion?.content == "ราคาที่")

    #expect(talk("New Chat 12/3/2026 12:00 PM", asked("yo")).firstQuestion == nil)
    #expect(talk("yo", said("yo")).firstQuestion == nil && talk("yo").firstQuestion == nil)
  }

  @Test func onlyAnAnswerWithWordsCanBecomeAPodcast() {
    #expect(talk("", asked("Gold?"), said("It fell.")).canBecomePodcast)
    #expect(talk("", asked("Gold?"), said("It fell."), asked(Talks.podcast)).canBecomePodcast) // That didn't work
    #expect(!talk("", asked("Gold?")).canBecomePodcast)

    let clip = Message(id: "c", isMine: false, clip: URL(string: "https://test.example/a.mp3"))
    let draft = Message(id: "d", isMine: false, draft: .new(Written()))
    #expect(!talk("", clip).canBecomePodcast && !talk("", draft).canBecomePodcast)
  }
}
