import Foundation
import Testing
@testable import Patongko

struct InLinesTests {
  private func lines(in text: String, thenBreaks: Bool = false) async -> [String] {
    let bytes = AsyncThrowingStream<UInt8, any Error> { stream in
      for byte in text.utf8 { stream.yield(byte) }
      stream.finish(throwing: thenBreaks ? URLError(.networkConnectionLost) : nil)
    }
    var lines: [String] = []
    do { for try await line in bytes.inLines { lines.append(String(decoding: line, as: UTF8.self)) } } catch {}
    return lines
  }

  @Test func givesEachLineAlsoAnEndingWithoutOne() async {
    #expect(await lines(in: "{\"a\":1}\n{\"b\":2}\n") == [#"{"a":1}"#, #"{"b":2}"#])
    #expect(await lines(in: "one\ntwo") == ["one", "two"])
    #expect(await lines(in: "").isEmpty)
  }

  // JSON can have these in the middle of a text, and Apple's own `lines` would end there
  @Test func onlyEndsALineWhereTheServerDoes() async {
    #expect(await lines(in: "ทอง\u{2028}ขึ้น\u{85}\n") == ["ทอง\u{2028}ขึ้น\u{85}"])
  }

  @Test func leavesOutHalfALineWhenTheConnectionBreaks() async {
    #expect(await lines(in: "one\ntw", thenBreaks: true) == ["one"])
  }
}
