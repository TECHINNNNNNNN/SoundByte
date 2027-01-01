import Testing
@testable import Patongko

struct TextBoxTests {
  @Test func keepsTheTextOnOneLine() {
    #expect("Results\nand\r\nstories".asLine(atMost: 255) == "Results and stories")
  }

  // The server counts like JavaScript: an emoji is two or more
  @Test func stopsWhereTheServerWould() {
    #expect(String(repeating: "a", count: 300).asLine(atMost: 255).count == 255)
    #expect(String(repeating: "⚽️", count: 200).asLine(atMost: 255).utf16.count <= 255)
    #expect("ข่าวเช้า".asLine(atMost: 255) == "ข่าวเช้า")
  }

  @Test func knowsTheReturnKey() {
    #expect("Serie A\n".isReturnKey(after: "Serie A"))
    #expect("Serie\n A".isReturnKey(after: "Serie A"))
    #expect("\n".isReturnKey(after: ""))
    #expect("why dont".isReturnKey(after: "why don") == false)
  }

  @Test func autocorrectCanFixTheLastWordAtTheSameMoment() {
    #expect("why don't\n".isReturnKey(after: "why dont"))
    #expect("the\n".isReturnKey(after: "teh"))
  }

  @Test func pastedTextIsNoReturnKey() {
    #expect("Results\nstories\n".isReturnKey(after: "") == false)
    #expect("Football\n".isReturnKey(after: "") == false)
    #expect("News about gold\n".isReturnKey(after: "News ") == false)
    #expect("News\nand stories".isReturnKey(after: "News") == false)
  }
}
