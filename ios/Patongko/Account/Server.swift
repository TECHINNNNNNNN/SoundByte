import Foundation

// Asks our server something. Its address is in the project's settings, as API_URL.
struct Server {
  // Why it didn't work, in words for the person
  struct Problem: LocalizedError {
    var status: Int?
    let errorDescription: String?

    // A real no. Without an answer, or after a 500 or a 502, it can still have worked.
    var isNo: Bool { status.map { $0 < 500 } ?? false }

    static let noConnection = Problem(errorDescription: "Can't connect. Please try again.")
  }

  // An answer that comes line by line
  typealias Lines = AsyncThrowingStream<Data, any Error>

  var send = { (request: URLRequest) in try await session.data(for: request) }
  var stream = { (request: URLRequest) in
    let (bytes, response) = try await session.bytes(for: request)
    return (bytes.inLines, response)
  }

  // Keeps no cookies and no copies of answers
  private static let session = {
    let settings = URLSessionConfiguration.ephemeral
    settings.httpCookieStorage = nil
    settings.urlCache = nil
    return URLSession(configuration: settings)
  }()

  private static let address = URL(string: Bundle.main.object(forInfoDictionaryKey: "API_URL") as! String)!

  // The address of something the browser opens, not us
  static func page(_ path: String, _ items: [URLQueryItem]) -> URL {
    address.appending(path: path).appending(queryItems: items)
  }

  // How many seconds it may stay silent. The database can need 3 to wake up, so this is plenty.
  static let patience: TimeInterval = 20

  enum Method: String { case get = "GET", post = "POST", put = "PUT", patch = "PATCH", delete = "DELETE" }

  // How the rest of the app asks it something, sends it something, or listens to an answer while it's being written
  typealias Ask = (_ path: String) async throws -> Data
  typealias Send = (
    _ method: Method, _ path: String, _ body: (any Encodable)?, _ timeout: TimeInterval
  ) async throws -> Data
  typealias Listen = (_ path: String, _ body: any Encodable, _ timeout: TimeInterval) async throws -> Lines

  func ask(
    _ path: String, _ method: Method = .get, token: String? = nil, body: (any Encodable)? = nil,
    timeout: TimeInterval = patience
  ) async throws -> Data {
    let request = try request(path, method, token: token, body: body, timeout: timeout)
    guard let (answer, response) = try? await send(request) else { throw Problem.noConnection }
    if let status = Self.badStatus(of: response) { throw Self.problem(status, answer) }
    return answer
  }

  // Gives back the lines while they're still coming
  func listen(_ path: String, token: String, body: any Encodable, timeout: TimeInterval) async throws -> Lines {
    let request = try request(path, .post, token: token, body: body, timeout: timeout)
    guard let (lines, response) = try? await stream(request) else { throw Problem.noConnection }
    if let status = Self.badStatus(of: response) {
      var answer = Data()
      do { for try await line in lines { answer += line } } catch {} // Without its reason it's still a no
      throw Self.problem(status, answer)
    }
    return lines
  }

  private func request(
    _ path: String, _ method: Method, token: String?, body: (any Encodable)?, timeout: TimeInterval
  ) throws -> URLRequest {
    var request = URLRequest(url: Self.address.appending(path: path), timeoutInterval: timeout)
    request.httpMethod = method.rawValue
    if let token {
      request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
    }
    if let body {
      request.setValue("application/json", forHTTPHeaderField: "Content-Type")
      request.httpBody = try JSONEncoder().encode(body)
    }
    return request
  }

  private static func badStatus(of response: URLResponse) -> Int? {
    let status = (response as? HTTPURLResponse)?.statusCode ?? 0
    return (200..<300).contains(status) ? nil : status
  }

  private static func problem(_ status: Int, _ answer: Data) -> Problem {
    // Some of our routes call it "message", others "error"
    let words = try? JSONDecoder().decode([String: String].self, from: answer)
    return Problem(
      status: status, errorDescription: words?["message"] ?? words?["error"] ?? "Something went wrong. Please try again."
    )
  }
}
