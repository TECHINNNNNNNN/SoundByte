import Testing
@testable import Patongko

struct ReadingTests {
  private func asked(_ id: String, _ words: String) -> Message { Message(id: id, isMine: true, content: words) }
  private func said(_ id: String, _ words: String) -> Message { Message(id: id, isMine: false, content: words) }
  private func wrote(_ id: String, _ draft: Draft) -> Message { Message(id: id, isMine: false, draft: draft) }
  private func ids(_ reading: Reading) -> [String] { reading.said.map(\.id) }

  private let five = Written(title: "Serie A", audioLength: 5)
  private let ten = Written(title: "Serie A", audioLength: 10)

  @Test func aNormalChatIsWhatWasSaidAndTheAnswerThatIsComing() {
    let reading = Reading([asked("1", "Hi"), said("2", "Hello"), asked("3", "News?")], coming: said("4", "Gold"))
    #expect(ids(reading) == ["1", "2", "3", "4"] && reading.draft == nil)
  }

  @Test func onlyTheLastShowCountsAndWhatMadeItIsLeftOut() {
    let chat = [asked("1", "Serie A"), wrote("2", .new(five)), asked("3", "10 minutes"), wrote("4", .new(ten))]
    let reading = Reading(chat)
    #expect(reading.said.isEmpty && reading.draft == .new(ten) && reading.before == five)
  }

  @Test func whileItRewritesTheRestOfTheShowStays() {
    let spicy = Written(mood: "spicy").over(five)
    let chat = [asked("1", "Serie A"), wrote("2", .new(spicy)), asked("3", "funny")]
    #expect(Reading(chat, coming: said("4", "")).said.isEmpty)

    let reading = Reading(chat, coming: wrote("4", .new(Written(title: "Serie A", mood: "friends"))))
    #expect(reading.draft == .new(Written(mood: "friends").over(five)) && reading.before == spicy)
  }

  @Test func aQuestionAboutSomethingElseIsNextToTheShow() {
    let chat = [asked("1", "Serie A"), wrote("2", .new(five)), asked("3", "Who won?")]
    #expect(ids(Reading(chat, coming: said("4", "Milan"))) == ["3", "4"])
    #expect(ids(Reading(chat + [said("4", "Milan")])) == ["3", "4"])
    #expect(ids(Reading(chat)) == ["3"]) // It went wrong, so there's no answer
  }

  @Test func anotherNewShowIsNotACorrection() {
    let milan = Written(title: "Serie A", searchQuery: "Milan", audioLength: 5)
    let chess = Written(title: "Chess", searchQuery: "Chess news", audioLength: 5)
    let chat = [asked("1", "Milan"), wrote("2", .new(milan)), asked("3", "And one about chess")]
    let both = Reading(chat + [wrote("4", .new(chess))])
    #expect(both.draft == .new(chess) && both.before == nil)

    // Its name alone could still be a new name for the same show
    func coming(_ draft: Written) -> Reading { Reading(chat, coming: wrote("4", .new(draft))) }
    #expect(coming(Written(title: "Chess")).draft == .new(milan))
    let begun = Written(title: "Chess", searchQuery: "Chess news")
    #expect(coming(begun).draft == .new(begun))
    #expect(coming(Written(title: "Rossoneri", searchQuery: "Milan")).before == milan)
  }

  @Test func aChangeToAShowOnTheTableNeverMixesWithANewOne() {
    let change = Draft.change("a", Written(audioLength: 2))
    let chat = [asked("1", "Serie A"), wrote("2", .new(five)), asked("3", "Make world news shorter")]
    let reading = Reading(chat + [wrote("4", change)])
    #expect(reading.said.isEmpty && reading.draft == change && reading.before == nil)
    #expect(Reading(chat, coming: wrote("4", .change("a", Written()))).draft == .change("a", Written()))
  }
}
