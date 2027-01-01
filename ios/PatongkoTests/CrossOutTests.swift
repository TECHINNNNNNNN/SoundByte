import Testing
@testable import Patongko

struct CrossOutTests {
  @Test(arguments: [
    ("Every Monday at 07:00, 5 minutes", "Every Monday at 07:00, 10 minutes", "Every Monday at 07:00 , -5- 10 minutes"),
    (
      "Every Monday at 07:00, 5 minutes", "Every day at 08:30, 5 minutes",
      "Every -Monday- day at -07:00- 08:30 , 5 minutes"
    ),
    ("Spicy, Thai", "Spicy, Thai, street voices", "Spicy , Thai , street voices"),
    ("Spicy, Thai, street voices", "Spicy, Thai", "Spicy , Thai -street- -voices-"),
    ("", "Spicy", "Spicy"),
    ("Spicy", "Spicy", "Spicy"),
  ])
  func crossesOutOnlyTheWordsThatChanged(was: String, now: String, line: String) {
    #expect(crossOut(was, now).map { $0.isOld ? "-\($0.text)-" : $0.text }.joined(separator: " ") == line)
  }

  @Test func findsTheWordsInThaiToo() {
    #expect(crossOut("ข่าวบันเทิงไทย", "ข่าวกีฬาไทย") == [
      Word(text: "ข่าวบันเทิง", isOld: true), Word(text: "ข่าวกีฬา"), Word(text: "ไทย", isJoined: true),
    ])
  }

  @Test func aCommaIsRightBehindItsWord() {
    #expect(crossOut("", "Spicy, Thai").map(\.isJoined) == [false, true, false])
  }

  @Test func aWordThatStaysIsStillTheSameOne() {
    func minutes(_ was: String) -> String? { crossOut(was, "Every day, 10 minutes").first { $0.text == "minutes" }?.id }
    #expect(minutes("Every day, 10 minutes") == minutes("Every Monday, 5 minutes"))
    let ids = crossOut("one one", "one two one").map(\.id)
    #expect(Set(ids).count == ids.count)
  }
}
