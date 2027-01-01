import Foundation

// A word of a line that was corrected with a pen
struct Word: Equatable, Identifiable {
  let text: String
  var isOld = false // Crossed out
  var isJoined = false // Without a space before it: a comma, and most words in Thai
  var count = 1 // The how manieth of the same word this is

  // The same when other words come or go, so on the paper only the new ones fade in
  var id: String { "\(isOld ? "old " : "")\(text) \(count)" }
}

// Puts a line next to how it was, the way you'd correct it with a pen: only the words that changed are crossed out, and
// the new ones come right after them. A comma is a word of its own, so it can be added without touching the rest.
func crossOut(_ was: String, _ now: String) -> [Word] {
  let (before, after) = (words(of: was), words(of: now))

  // How many words the rest of both lines have in common, from every place in them
  var same = Array(repeating: Array(repeating: 0, count: after.count + 1), count: before.count + 1)
  for i in before.indices.reversed() {
    for n in after.indices.reversed() {
      same[i][n] = before[i].text == after[n].text ? same[i + 1][n + 1] + 1 : max(same[i + 1][n], same[i][n + 1])
    }
  }

  var line: [Word] = []
  var (i, n) = (0, 0)
  while i < before.count || n < after.count {
    if i < before.count, n < after.count, before[i].text == after[n].text {
      line.append(after[n])
      (i, n) = (i + 1, n + 1)
    } else if n == after.count || (i < before.count && same[i + 1][n] >= same[i][n + 1]) {
      // A crossed-out comma would only be a dot
      if before[i].text != "," { line.append(Word(text: before[i].text, isOld: true)) }
      i += 1
    } else {
      line.append(after[n])
      n += 1
    }
  }

  var seen: [String: Int] = [:]
  for i in line.indices {
    if i > 0, line[i - 1].isOld, line[i].text != "," { line[i].isJoined = false }
    seen[line[i].id, default: 0] += 1
    line[i].count = seen[line[i].id]!
  }
  return line
}

private func words(of line: String) -> [Word] {
  line.split(whereSeparator: \.isWhitespace).flatMap { String($0).wordsAndCommas }
}

extension String {
  // Of a piece without spaces. In Thai that can be a whole sentence.
  fileprivate var wordsAndCommas: [Word] {
    var starts: Set<Index> = [startIndex]
    for comma in ranges(of: ",") { starts.formUnion([comma.lowerBound, comma.upperBound]) }
    if isThai {
      enumerateSubstrings(in: startIndex..., options: [.byWords, .substringNotRequired]) { _, word, _, _ in
        starts.insert(word.lowerBound)
      }
    }
    starts.remove(endIndex)
    let sorted = starts.sorted()
    return zip(sorted, sorted.dropFirst() + [endIndex]).map { start, end in
      Word(text: String(self[start..<end]), isJoined: start != startIndex)
    }
  }
}
