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

  // Breaks a text into lines that fit. When it may only take so many, the last one ends with dots.
  // SwiftUI can do this too, but it lets Thai run off the paper, and then counts a line too many.
  func lines(of text: String, width: CGFloat, atMost most: Int = .max) -> [String] {
    var rest = text.split(whereSeparator: \.isNewline).joined(separator: " ")
    var lines: [String] = []
    let room = width - 1 // The typesetter forgets the gap after the last letter

    while self.width(of: rest) > room {
      let isLast = lines.count == most - 1
      let typesetter = CTTypesetterCreateWithAttributedString(written(rest))
      let end = CTTypesetterSuggestLineBreak(typesetter, 0, isLast ? room - self.width(of: "…") : room)
      if end == 0 { break } // Not even one letter fits
      let line = (rest as NSString).substring(to: end).trimmingCharacters(in: .whitespaces)
      if isLast { return lines + [line + "…"] }

      lines.append(line)
      rest = (rest as NSString).substring(from: end).trimmingCharacters(in: .whitespaces)
    }
    return lines + [rest]
  }

  private func written(_ text: String) -> NSAttributedString {
    NSAttributedString(string: text, attributes: [
      .font: UIFont(name: "Charm-Regular", size: size)!, .tracking: tracking, .ligature: 0,
    ])
  }
}
