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
}
