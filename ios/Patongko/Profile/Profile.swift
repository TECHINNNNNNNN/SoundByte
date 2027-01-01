import Foundation
import Observation

// The person at the table: who they are, and their plan
@Observable
final class Profile {
  private(set) var user: User?
  private(set) var plan: Plan?
  private(set) var cantLoadPlan = false

  struct User: Decodable, Equatable {
    let name: String?
    let email: String
    let emailVerified: Bool
  }

  private let ask: Server.Ask
  private let send: Server.Send

  // Starts with what the server said the last time
  init(
    ask: @escaping Server.Ask, lastAnswer: (_ path: String) -> SavedAnswer? = { _ in nil },
    send: @escaping Server.Send = { _, _, _, _ in Data() }
  ) {
    self.ask = ask
    self.send = send
    user = lastAnswer(Self.me).flatMap { try? Self.user(in: $0.data) }
    if let status = lastAnswer(Self.status), let usage = lastAnswer(Self.usage),
      let last = try? Plan(status: status.data, usage: usage.data), last.periodEnd > .now {
      plan = last // Last month's numbers say nothing about this one
    }
  }

  // Until we know better, nobody is asked to confirm anything
  var emailConfirmed: Bool { user?.emailVerified ?? true }

  // Without internet it keeps what it had
  func look() async {
    async let plan: Void = lookAtPlan()
    if let latest = try? await Self.user(in: ask(Self.me)) { user = latest }
    await plan
  }

  func changeName(to name: String) async throws {
    user = try Self.user(in: await send(.patch, Self.me, ["name": name], Server.patience))
    Task { await look() } // So the copy on the phone has the new name too
  }

  private func lookAtPlan() async {
    do {
      async let status = answer(to: Self.status)
      async let usage = answer(to: Self.usage)
      plan = try await Plan(status: status, usage: usage)
      cantLoadPlan = false
    } catch {
      if !Task.isCancelled { cantLoadPlan = true }
    }
  }

  private func answer(to path: String) async throws -> Data { try await ask(path) }

  static let me = "/api/auth/me"
  private static let status = "/api/payments/subscription-status"
  private static let usage = "/api/payments/usage"

  private static func user(in answer: Data) throws -> User {
    struct Me: Decodable { let user: User }
    return try JSONDecoder().decode(Me.self, from: answer).user
  }
}
