import SwiftUI

// What's on the paper they picked up
struct PickedUp: View {
  @Binding var held: Held?
  let paper: Held.Paper
  let shows: Shows
  let talks: Talks
  let sound: Sound
  @Binding var newShow: Order

  @Environment(Account.self) private var account
  @Environment(Profile.self) private var profile

  var body: some View {
    switch paper {
    case .order:
      OrderPaper(order: $newShow, send: order)
    case .account:
      AccountPaper(
        profile: profile,
        changeName: { held?.more = .name },
        logOut: { Task { await account.logOut() } },
        delete: { held?.more = .delete },
        openPrivacy: { held?.more = .privacy }
      )
    case .teapot:
      AskPaper(talks: talks) { talk in
        if held?.paper == .teapot { held?.more = .talk(talk) }
      }
    case .show(let id):
      if let show = shows.all?.first(where: { $0.id == id }) {
        ShowPaper(
          show: show, shows: shows, sound: sound,
          openEpisodes: { held?.more = .episodes(shows.episodes(of: id)) },
          change: { held?.more = .change },
          throwAway: { try await throwAway(id) }
        )
      } else {
        Title("This show isn't here anymore")
      }
    }
  }

  // Saving takes a moment. Someone who put the paper away meanwhile stays where they are now.
  private func order() async throws {
    try await shows.order(newShow)
    newShow = .new()
    if held?.paper == .order { $held.putBack() }
  }

  private func throwAway(_ show: Show.ID) async throws {
    try await shows.throwAway(show)
    sound.forget { $0.from == show }
    if held?.paper == .show(show) { $held.putBack() }
    await shows.look() // There may be enough left for the other shows now
  }
}
