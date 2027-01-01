import SwiftUI

// A marble table in an old Thai-Chinese coffee shop, with your shows on its bills. The telephone plays the newest episode.
struct Table: View {
  let logOut: () async -> Void

  @Environment(\.scenePhase) private var scenePhase
  @State private var shows: Shows
  @State private var sound = Sound()
  @State private var held: Held?

  init(
    ask: @escaping (_ path: String) async throws -> Data,
    lastAnswer: @escaping (_ path: String) -> SavedAnswer?,
    logOut: @escaping () async -> Void
  ) {
    self.logOut = logOut
    _shows = State(initialValue: Shows(ask: ask, lastAnswer: lastAnswer))
  }

  var body: some View {
    ZStack {
      table
      InHand(held: $held, shows: shows, sound: sound)
    }
    .preferredColorScheme(.light)
    // Each time the app opens, so this morning's episode is there without a restart
    .task(id: scenePhase) {
      if scenePhase != .active { return }
      await shows.look()
      await shows.keepLooking()
    }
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
      cantLoad: shows.cantLoad, cantPlay: sound.failed != nil, emailConfirmed: shows.emailConfirmed, shows: sure
    )

    ZStack(alignment: .topLeading) {
      if let note {
        Slip(note: note, tryAgain: shows.look)
          .id(note)
          .transition(.opacity)
      }
    }
    .animation(.easeOut(duration: 0.4), value: note)
    Telephone(newest: sure.newest, sound: sound)
    Steam()
    Bills(shows: all, mayBeOld: shows.mayBeOld, emailConfirmed: shows.emailConfirmed, sound: sound, held: $held)
    OrderBook(count: shows.all?.count, logOut: logOut)
  }
}
