import Foundation
import Testing
@testable import Patongko

struct PartTests {
  private func read(_ text: String, isComing: Bool = false) -> String {
    let paragraphs = text.paragraphs
    return paragraphs.indices.map { i in
      paragraphs[i].parts(isComing: isComing && i == paragraphs.count - 1).map(\.text).joined()
    }.joined(separator: "\n")
  }

  @Test func splitsAnAnswerIntoParagraphs() {
    #expect("First.\n\nSecond.\n".paragraphs == ["First.", "Second."])
  }

  @Test func readsBoldWordsAndLinks() {
    #expect("The **moon** in [Nature](https://example.com/a?b=1).".parts() == [
      Part(text: "The "), Part(text: "moon", isBold: true), Part(text: " in "),
      Part(text: "Nature", link: URL(string: "https://example.com/a?b=1")), Part(text: "."),
    ])
  }

  @Test func neverMakesALinkOfAnythingButAWebAddress() {
    #expect("[x](javascript:alert(1))".parts() == [Part(text: "[x](javascript:alert(1))")])
    #expect("[x](mailto:x@y.test?body=hi)".parts() == [Part(text: "[x](mailto:x@y.test?body=hi)")])
  }

  @Test func onlyOurOwnWordsMayLinkToAnEmailAddress() {
    #expect("Write to [me](mailto:me@shop.test) (Boom)".ownParts == [
      Part(text: "Write to "), Part(text: "me", link: URL(string: "mailto:me@shop.test")), Part(text: " (Boom)"),
    ])
  }

  @Test(arguments: [
    ("It fell ([AP](https://ap.com/a)).", "It fell AP."),
    ("It fell ([AP](https://ap.com/a), [BBC](https://bbc.com/b)).", "It fell AP, BBC."),
    ("It fell (a bit).", "It fell (a bit)."),
    ("### Today\n- one\n* two", "Today\none\ntwo"),
  ])
  func dropsTheMarksOfTitlesAndListsAndTheBracketsAroundLinks(answer: String, paper: String) {
    #expect(read(answer) == paper)
  }

  @Test func whatIsStillComingOnlyGetsLongerAndNeverShowsItsMarks() {
    let answer = """
      **Two things** happened.

      - Gold fell on *Monday*, says [AP](https://apnews.com/a).\u{20}
      - ทองไทยลง **100 บาท** ([TNN](https://tnn.co/b))

      Want a podcast?
      """
    let whole = read(answer)
    for length in 0...answer.count {
      let now = read(String(answer.prefix(length)), isComing: true)
      #expect(whole.hasPrefix(now), "after \(length) letters it shows: \(now)")
      #expect(!["**", "[", "](", "https"].contains { now.contains($0) }, "it shows: \(now)")
    }
  }

  @Test(arguments: [
    ("Gold fe", "Gold "), ("Gold fell ", "Gold fell "), ("Gold", ""), ("", ""),
    ("ราคาทองวัน", "ราคาทอง"), // Thai has no spaces
    ("He [Trump] said so", "He [Trump] said "),
  ])
  func keepsBackAWordUntilTheNextOneStarts(text: String, soFar: String) {
    #expect(text.soFar == soFar)
  }

  @Test(arguments: ["*", "**", "**Eur", "**Europe*", "[", "[AP", "[AP]", "[AP](", "[AP](https://apnews.com/a"])
  func keepsBackBoldWordsAndLinksUntilTheyAreWhole(half: String) {
    #expect("He said \(half)".soFar == "He said ")
    #expect("He said (\(half)".soFar == "He said ")
  }

  @Test(arguments: [("ราคาทอง", true), ("gold in ไทย", true), ("฿71,250 for gold", false)])
  func thaiNeedsMoreRoomButAPriceInBahtDoesNot(text: String, isThai: Bool) {
    #expect(text.isThai == isThai)
  }

  @Test func breaksTheLinesWhereThePaperEnds() {
    let link = URL(string: "https://ap.com")
    let parts = [Part(text: "Gold "), Part(text: "fell today", isBold: true), Part(text: ", AP", link: link)]
    #expect(parts.broken(into: ["Gold fell", "today, AP"]) == [
      Part(text: "Gold "), Part(text: "fell\ntoday", isBold: true), Part(text: ", AP", link: link),
    ])
    #expect([Part(text: "ราคาทอง")].broken(into: ["ราคา", "ทอง"]) == [Part(text: "ราคา\nทอง")])
  }
}
