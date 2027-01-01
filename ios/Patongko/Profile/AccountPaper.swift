import SwiftUI

// Who you are, your plan and how much of it is left
struct AccountPaper: View {
  let profile: Profile
  let changeName: () -> Void
  let logOut: () -> Void
  let delete: () -> Void
  let openPrivacy: () -> Void

  var body: some View {
    ViewThatFits(in: .vertical) {
      lines
      ScrollView { lines }.scrollIndicators(.hidden)
    }
    .animation(.easeOut(duration: 0.4), value: profile.plan)
    // What's left changes with every episode and every answer
    .task { await profile.look() }
  }

  private var lines: some View {
    VStack(alignment: .leading, spacing: 0) {
      Title(profile.user?.name ?? "Your account")
      Fact(profile.user?.email ?? " ")
      if let plan = profile.plan {
        PlanLines(plan: plan)
          .transition(.opacity)
      } else {
        Fact(profile.cantLoadPlan ? "We couldn't look up your plan" : "One moment")
      }
      HStack(alignment: .top, spacing: 0) {
        Tool(drawing: .pencil, name: "Change name", action: changeName)
        Tool(drawing: .out, name: "Log out", action: logOut)
        Tool(drawing: .bin, name: "Delete account", action: delete)
      }
      .padding(.top, 10)
      Answer(words: "Privacy", action: openPrivacy)
    }
    .frame(maxWidth: .infinity, alignment: .leading)
  }
}
