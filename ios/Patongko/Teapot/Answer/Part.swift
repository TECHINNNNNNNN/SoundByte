import Foundation

// A piece of an answer that's written in one way
struct Part: Equatable {
  var text: String
  var isBold = false
  var link: URL?
}

extension String {
  // An answer without its empty lines
  var paragraphs: [String] {
    split(whereSeparator: \.isNewline).map(String.init).filter { !$0.allSatisfy(\.isWhitespace) }
  }

  // Reads the **bold** and [links](https://...) that the model writes in a paragraph, and drops its other marks.
  // Of one that's still coming, it leaves out the last bit until that is whole.
  func parts(isComing: Bool = false) -> [Part] {
    let text = replacing(/^\s*(#{1,6}|[-*])\s+/, with: "") // "### Title" and "- point"
      .replacing(/\(((?:\[[^\]]+\]\(https?:\/\/[^\s)]+\)[,;]?\s*)+)\)?/) { $0.1 } // Links in brackets

    var parts: [Part] = []
    var end = text.startIndex
    for mark in text.matches(of: /\*\*(.+?)\*\*|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/) {
      parts.append(Part(text: String(text[end..<mark.range.lowerBound])))
      if let bold = mark.1 {
        parts.append(Part(text: String(bold), isBold: true))
      } else if let name = mark.2, let address = mark.3 {
        parts.append(Part(text: String(name), link: URL(string: String(address))))
      }
      end = mark.range.upperBound
    }
    let rest = String(text[end...])
    parts.append(Part(text: isComing ? rest.soFar : rest))
    return parts.filter { !$0.text.isEmpty }
  }

  // Our own words instead of the model's. Their [links](address) may go anywhere, also to an email address.
  var ownParts: [Part] {
    guard let text = try? AttributedString(markdown: self) else { return [Part(text: self)] }
    return text.runs.map { Part(text: String(text.characters[$0.range]), link: $0.link) }
  }

  // What you can already read of a text that's still being written: no half words, and no half **bold** or [link](https
  var soFar: String {
    let whole = replacing(/(\*\*.*|\[[^\]]*(\](\([^)]*)?)?)$/, with: "")
    let start = whole.lastIndex(where: \.isWhitespace).map(whole.index(after:)) ?? whole.startIndex
    guard whole[start...].isThai else { return String(whole[..<start]) }

    // Thai has no spaces, so its words need a dictionary
    var lastThai = start..<start
    whole.enumerateSubstrings(in: start..., options: [.byWords, .substringNotRequired]) { _, word, _, _ in
      lastThai = word
    }
    return String(whole[..<(lastThai.upperBound == whole.endIndex ? lastThai.lowerBound : lastThai.upperBound)])
  }
}

extension [Part] {
  // The same parts with the line breaks of the paper in them. The spaces at those breaks are gone.
  func broken(into lines: [String]) -> [Part] {
    var letters = flatMap { part in part.text.map { (letter: $0, part: part) } }[...]
    var broken: [Part] = []

    for (number, line) in lines.enumerated() {
      if number > 0 { broken[broken.count - 1].text.append("\n") }
      for letter in line {
        letters = letters.drop { $0.letter != letter }
        guard let part = letters.popFirst()?.part else { return broken }
        if let last = broken.last, last.isBold == part.isBold, last.link == part.link {
          broken[broken.count - 1].text.append(letter)
        } else {
          broken.append(Part(text: String(letter), isBold: part.isBold, link: part.link))
        }
      }
    }
    return broken
  }
}
