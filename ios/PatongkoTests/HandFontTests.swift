import CoreGraphics
import Testing
@testable import Patongko

struct HandFontTests {
  private let hand = HandFont(size: 20)

  @Test func whatFitsStaysAsItIs() {
    #expect(hand.cut("Thailand", to: 1, width: 300) == "Thailand")
    #expect(hand.cut("", to: 2, width: 300) == "")
  }

  @Test func aLongTextKeepsWholeWordsAndEndsWithDots() {
    let text = "The one story everyone in Thailand is talking about today"
    let cut = hand.cut(text, to: 1, width: 200)
    #expect(cut.hasSuffix("…"))
    #expect(text.hasPrefix("\(cut.dropLast()) "))
  }

  @Test(arguments: [
    "น้ำมัน ค่าไฟ ไข่ดาว หวย และทุกอย่างที่ป้าร้านข้าวแกงพูดถึงตั้งแต่ตีห้าจนถึงเที่ยงวัน",
    "New models, who is suing whom, and what it means for people who write code for a living",
  ]) func aCutTextNeverRunsOffThePaper(text: String) {
    for width in stride(from: CGFloat(120), through: 280, by: 10) {
      #expect(hand.width(of: hand.cut(text, to: 1, width: width)) <= width)
    }
  }

  @Test func twoLinesHoldMoreThanOne() {
    let text = "The one story everyone in Thailand is talking about today"
    #expect(hand.cut(text, to: 2, width: 200).count > hand.cut(text, to: 1, width: 200).count)
  }
}
