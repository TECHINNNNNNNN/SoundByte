import Foundation

extension JSONDecoder {
  // Reads what our server sends. Its dates look like "2026-12-31T01:30:00.000Z".
  static let server = {
    let decoder = JSONDecoder()
    decoder.dateDecodingStrategy = .custom { date in
      let words = try date.singleValueContainer().decode(String.self)
      return try Date(words, strategy: Date.ISO8601FormatStyle(includingFractionalSeconds: true))
    }
    return decoder
  }()
}
