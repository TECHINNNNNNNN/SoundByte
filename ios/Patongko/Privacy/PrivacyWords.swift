import Foundation

// What the privacy paper says. It's the website's own file, put into the app when it's built.
struct PrivacyWords: Decodable {
  struct Part: Decodable {
    let title: String
    let lines: [String]
  }

  let title: String
  let about: String
  let parts: [Part]
  let changed: String

  static let ours = {
    let file = Bundle.main.url(forResource: "privacyWords", withExtension: "json")!
    let site = Bundle.main.object(forInfoDictionaryKey: "SITE") as! String
    let words = try! String(contentsOf: file, encoding: .utf8).replacing("{site}", with: site)
    return try! JSONDecoder().decode(PrivacyWords.self, from: Data(words.utf8))
  }()
}
