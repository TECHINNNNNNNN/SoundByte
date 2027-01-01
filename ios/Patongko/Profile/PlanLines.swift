import SwiftUI

// Your plan, and how much of this month is gone
struct PlanLines: View {
  let plan: Plan

  var body: some View {
    VStack(alignment: .leading, spacing: 0) {
      if let problem = plan.problem { About(problem) }
      About(plan.allows)
      Fact(plan.soFar)
      MonthBar(used: plan.used, kept: plan.kept)
      if plan.kept > 0 { Fact("\(plan.kept)% is kept for your next episodes") }
      Fact("A new month starts on \(plan.periodEnd.day())")
    }
  }
}
