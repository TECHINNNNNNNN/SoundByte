import Observation

// Emails someone a new link to confirm their address. `answer` says what came of it.
@Observable
final class ConfirmLink {
  private(set) var answer: String?
  private let ask: Server.Send

  init(ask: @escaping Server.Send) { self.ask = ask }

  func send() async {
    answer = "One moment"
    do {
      _ = try await ask(.post, "/api/auth/send-confirm-email", nil, Server.patience)
      answer = "Sent. Look in your inbox, and in spam"
    } catch {
      answer = error.localizedDescription
    }
  }

  // So they can ask again
  func forget() { answer = nil }
}
