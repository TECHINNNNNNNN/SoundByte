import CoreGraphics
import Testing
@testable import Patongko

struct HandFontTests {
  private let hand = HandFont(size: 20)
  private let english = "New models, who is suing whom, and what it means for people who write code for a living"
  private let thai = "น้ำมัน ค่าไฟ ไข่ดาว หวย และทุกอย่างที่ป้าร้านข้าวแกงพูดถึงตั้งแต่ตีห้าจนถึงเที่ยงวัน"

  @Test func whatFitsStaysAsItIs() {
    #expect(hand.lines(of: "Thailand", width: 300) == ["Thailand"])
    #expect(hand.lines(of: "", width: 300) == [""])
    #expect(hand.lines(of: "One\ntwo", width: 300) == ["One two"])
  }

  @Test func aLongTextBreaksBetweenWordsAndLosesNothing() {
    let lines = hand.lines(of: english, width: 200)
    #expect(lines.count > 2 && lines.joined(separator: " ") == english)
    #expect(hand.lines(of: thai, width: 200).joined().filter { $0 != " " } == thai.filter { $0 != " " })
  }

  @Test func whatDoesNotFitEndsWithDots() {
    let lines = hand.lines(of: english, width: 200, atMost: 2)
    #expect(lines.count == 2 && lines[1].hasSuffix("…"))
    #expect(english.hasPrefix("\(lines.joined(separator: " ").dropLast()) "))
  }

  @Test func noLineRunsOffThePaper() {
    for text in [english, thai] {
      for width in stride(from: CGFloat(40), through: 280, by: 4) {
        let lines = hand.lines(of: text, width: width) + hand.lines(of: text, width: width, atMost: 2)
        #expect(lines.allSatisfy { hand.width(of: $0) <= width })
      }
    }
  }
}
