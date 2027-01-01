import SwiftUI

// A marble table in an old Thai-Chinese coffee shop, with your shows on its bills. The telephone plays the newest episode.
struct Table: View {
  let account: Account

  @Environment(\.scenePhase) private var scenePhase
  @State private var profile: Profile
  @State private var shows: Shows
  @State private var talks: Talks
  @State private var confirmLink: ConfirmLink
  @State private var sound = Sound()
  @State private var held: Held?

  init(account: Account) {
    self.account = account
    _profile = State(initialValue: Profile(ask: account.ask, lastAnswer: account.lastAnswer, send: account.send))
    _shows = State(initialValue: Shows(ask: account.ask, lastAnswer: account.lastAnswer, send: account.send))
    _talks = State(
      initialValue: Talks(
        ask: account.ask, lastAnswer: account.lastAnswer, send: account.send, listen: account.listen
      )
    )
    _confirmLink = State(initialValue: ConfirmLink(ask: account.send))
  }

  var body: some View {
    ZStack {
      table
      InHand(held: $held, shows: shows, talks: talks, sound: sound)
    }
    .environment(account)
    .environment(profile)
    .preferredColorScheme(.light)
    // Each time the app opens, so this morning's episode is there without a restart
    .task(id: scenePhase) {
      if scenePhase != .active { return }
      confirmLink.forget()
      await look()
      await shows.keepLooking()
    }
  }

  private func look() async {
    async let person: Void = profile.look()
    await shows.look()
    await person
  }

  private var table: some View {
    let isLaid = shows.all != nil || shows.cantLoad

    return GeometryReader { screen in
      let page = TablePage(screen: screen.size)

      ZStack(alignment: .topLeading) {
        TablePhoto()
        MoreWall()
        if isLaid { things }
        // The bare table lies over your things until all of them are there, and then fades away.
        // Fading the things themselves would change the colour of the ink, because that mixes with the paper under it.
        TablePhoto()
          .opacity(isLaid ? 0 : 1)
          .animation(.easeOut(duration: 0.4), value: isLaid)
          .allowsHitTesting(false)
      }
      .environment(\.pixel, page.pixel)
      .frame(width: page.size.width, height: page.size.height)
      .offset(x: page.left, y: page.top)
    }
    .background(Color(hex: 0x1C120D))
    .ignoresSafeArea()
  }

  @ViewBuilder private var things: some View {
    let all = shows.all ?? []
    let sure = shows.mayBeOld ? [] : all // Yesterday's episode isn't the newest one anymore
    let note = Note.pick(
      cantLoad: shows.cantLoad, cantPlay: sound.failed != nil, episodeFailed: shows.failed != nil,
      emailConfirmed: profile.emailConfirmed, cardDeclined: profile.plan?.paymentFailed ?? false, shows: sure
    )

    ZStack(alignment: .topLeading) {
      if let note {
        Slip(note: note, answer: note == .confirmEmail ? confirmLink.answer : nil) { answer(note) }
          .id(note)
          .transition(.opacity)
      }
    }
    .animation(.easeOut(duration: 0.4), value: note)
    Telephone(newest: sure.newest, sound: sound)
    Teapot { held = Held(paper: .teapot, spot: nil) }
    Bills(shows: all, mayBeOld: shows.mayBeOld, emailConfirmed: profile.emailConfirmed, sound: sound, held: $held)
    OrderBook(count: shows.all?.count, held: $held)
  }

  private func answer(_ note: Note) {
    if note == .cantLoad { Task { await look() } }
    if note == .episodeFailed, let failed = shows.failed { held = Held(paper: .show(failed.show), spot: nil) }
    if note == .cardDeclined { held = Held(paper: .account, spot: nil) }
    if note == .confirmEmail {
      Task {
        await confirmLink.send()
        await profile.look() // They may have confirmed it on the website already
      }
    }
  }
}
