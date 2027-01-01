import Foundation

// What someone may order, and how much of this month is left. The server counts in tokens, people see percent.
struct Plan: Equatable {
  let hasPro: Bool // Admins too, and they don't pay
  let isPaying: Bool // Also when their last payment failed, because then there's still a plan to end
  let paymentFailed: Bool
  let used: Int
  let kept: Int // For episodes that are still to come
  let periodEnd: Date

  // Reads the answers to two questions: what they have, and what they used
  init(status: Data, usage: Data) throws {
    let status = try JSONDecoder.server.decode(Status.self, from: status)
    let month = try JSONDecoder.server.decode(Month.self, from: usage)

    // Rounded up, so that something small doesn't look like nothing
    func percent(_ tokens: Int) -> Int { Int((Double(tokens) / Double(month.tokenLimit) * 100).rounded(.up)) }

    hasPro = status.hasPro
    isPaying = status.hasSubscription || status.paymentFailed
    paymentFailed = status.paymentFailed
    used = min(100, percent(month.tokensUsed))
    kept = min(100 - used, percent(month.tokensAllocated))
    periodEnd = month.periodEnd
  }

  private struct Status: Decodable { let hasPro, hasSubscription, paymentFailed: Bool }

  private struct Month: Decodable {
    let tokensUsed, tokensAllocated, tokenLimit: Int
    let periodEnd: Date
  }
}

// In words. Apple doesn't let an app say how to get more, so that's only on the website.
extension Plan {
  var allows: String {
    if hasPro { return "Pro: a new episode every day, up to 10 minutes" }
    return "\(paymentFailed ? "For now" : "Free"): one episode a week, up to 5 minutes"
  }

  var problem: String? {
    paymentFailed ? "Your card didn't go through\(hasPro ? "" : ", so Pro is off"). We've sent you an email about it." : nil
  }

  var soFar: String { used == 100 ? "Nothing left this month" : "You have used \(used)% of this month" }
}
