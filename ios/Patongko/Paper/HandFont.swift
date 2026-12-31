import SwiftUI

// Charm, the handwriting on every paper
struct HandFont {
  let size: CGFloat

  var font: Font { .custom("Charm-Regular", fixedSize: size) }
  // The room between letters. It also keeps "T" and "h" two letters, instead of one sign.
  var tracking: CGFloat { size * 0.012 }
  // The height the font wants for a line. That's a lot, because of the Thai vowels.
  var ownLine: CGFloat { size * 1.549 }

  // How wide a text gets on one line
  func width(of text: String) -> CGFloat {
    CTLineGetTypographicBounds(CTLineCreateWithAttributedString(written(text)), nil, nil, nil)
  }

  // Keeps the words that fit on so many lines and ends with dots. SwiftUI can do this too, but it lets Thai
  // run off the paper.
  func cut(_ text: String, to lines: Int, width: CGFloat) -> String {
    let words = written(text)
    let typesetter = CTTypesetterCreateWithAttributedString(words)
    let width = width - 1 // A hair of room, or the dots can end up on the next line

    var start = 0
    for _ in 1..<lines where start < words.length {
      start += CTTypesetterSuggestLineBreak(typesetter, start, width)
    }
    let last = (text as NSString).substring(from: start)
    if self.width(of: last.trimmingCharacters(in: .whitespaces)) <= width { return text }

    let end = start + CTTypesetterSuggestLineBreak(typesetter, start, width - self.width(of: "…"))
    return (text as NSString).substring(to: end).trimmingCharacters(in: .whitespaces) + "…"
  }

  private func written(_ text: String) -> NSAttributedString {
    NSAttributedString(string: text, attributes: [
      .font: UIFont(name: "Charm-Regular", size: size)!, .tracking: tracking, .ligature: 0,
    ])
  }
}
