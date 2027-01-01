import SwiftUI

// What's on the paper that lies on top of the one they picked up
struct OnTop: View {
  @Binding var held: Held?
  let paper: Held.Paper // The one under it
  let more: Held.More
  let shows: Shows
  let talks: Talks
  let sound: Sound
  @Binding var drafted: Order?

  @Environment(Account.self) private var account
  @Environment(Profile.self) private var profile

  var body: some View {
    let show = shows.all?.first { paper == .show($0.id) }

    switch more {
    case .name:
      NamePaper(name: profile.user?.name ?? "", save: changeName, back: $held.turnBack)
    case .delete:
      DeletePaper(
        email: profile.user?.email ?? "", isPaying: profile.plan?.isPaying ?? false,
        erase: account.erase, back: $held.turnBack
      )
    case .privacy:
      PrivacyPaper(back: $held.turnBack)
    case .talk(let id):
      ChatPaper(
        id: id, talks: talks, shows: shows, sound: sound,
        save: { try await save($0, from: id) },
        openShow: { held = Held(paper: .show($0), spot: nil) },
        throwAway: { try await throwAway(id) },
        back: $held.turnBack
      )
    case .episodes(let episodes):
      if let show {
        EpisodesPaper(
          show: show, episodes: episodes, sound: sound,
          throwAway: { try await throwAway($0, from: episodes) }, back: $held.turnBack
        )
      } else {
        gone
      }
    case .change:
      if let show {
        ChangePaper(show: show, save: { try await change(show.id, to: $0) }, back: $held.turnBack)
      } else {
        gone
      }
    }
  }

  private var gone: some View { Title("This show isn't here anymore") }

  private func changeName(to name: String) async throws {
    try await profile.changeName(to: name)
    if held?.isName == true { $held.turnBack() }
  }

  private func change(_ show: Show.ID, to order: Order) async throws {
    try await shows.change(show, to: order)
    if held?.isChanging(show) == true { $held.turnBack() }
  }

  private func throwAway(_ episode: Episode.ID, from episodes: Episodes) async throws {
    try await episodes.throwAway(episode)
    sound.forget { $0.id == episode }
    await shows.look()
  }

  private func throwAway(_ talk: Talk.ID) async throws {
    try await talks.throwAway(talk)
    sound.forget { $0.from == talk }
    if held?.isTalk(talk) == true { $held.turnBack() }
  }

  // Orders the show that the teapot wrote down, or changes the one it's about. Then it's on the table.
  private func save(_ laid: Laid, from talk: Talk.ID) async throws {
    if let show = laid.show, let change = laid.change {
      try await shows.save(change, to: show.id)
    } else {
      // When an order seemed to fail, pressing again sends the same one, so they never get the show twice
      let order = Order(for: laid.now).again(after: drafted)
      drafted = order
      try await shows.order(order)
      drafted = nil
    }
    if held?.isTalk(talk) == true { $held.putBack() }
  }
}
