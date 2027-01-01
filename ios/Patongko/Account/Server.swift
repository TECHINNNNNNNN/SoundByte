import Foundation

// Asks our server something. Its address is in the project's settings, as API_URL.
struct Server {
  // Why it didn't work, in words for the person
  struct Problem: LocalizedError {
    var status: Int?
    let errorDescription: String?

    // A real no. Without an answer, or after a 500 or a 502, it can still have worked.
    var isNo: Bool { status.map { $0 < 500 } ?? false }
  }

  var send = { (request: URLRequest) in try await session.data(for: request) }

  // Keeps no cookies and no copies of answers
  private static let session = {
    let settings = URLSessionConfiguration.ephemeral
    settings.httpCookieStorage = nil
    settings.urlCache = nil
    return URLSession(configuration: settings)
  }()

  private static let address = URL(string: Bundle.main.object(forInfoDictionaryKey: "API_URL") as! String)!

  // How many seconds to wait for an answer. The database can need 3 to wake up, so this is plenty.
  static let patience: TimeInterval = 20

  enum Method: String { case get = "GET", post = "POST", put = "PUT", delete = "DELETE" }

  // How the rest of the app asks it something, or sends it something
  typealias Ask = (_ path: String) async throws -> Data
  typealias Send = (
    _ method: Method, _ path: String, _ body: (any Encodable)?, _ timeout: TimeInterval
  ) async throws -> Void

  func ask(
    _ path: String, _ method: Method = .get, token: String? = nil, body: (any Encodable)? = nil,
    timeout: TimeInterval = patience
  ) async throws -> Data {
    var request = URLRequest(url: Self.address.appending(path: path), timeoutInterval: timeout)
    request.httpMethod = method.rawValue
    if let token {
      request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
    }
    if let body {
      request.setValue("application/json", forHTTPHeaderField: "Content-Type")
      request.httpBody = try JSONEncoder().encode(body)
    }

    guard let (answer, response) = try? await send(request), let status = (response as? HTTPURLResponse)?.statusCode else {
      throw Problem(errorDescription: "Can't connect. Please try again.")
    }
    guard (200..<300).contains(status) else {
      // Some of our routes call it "message", others "error"
      let words = try? JSONDecoder().decode([String: String].self, from: answer)
      throw Problem(
        status: status,
        errorDescription: words?["message"] ?? words?["error"] ?? "Something went wrong. Please try again."
      )
    }
    return answer
  }
}
