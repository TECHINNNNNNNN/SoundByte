import SwiftUI

// What's written on the paper of a chat: what you asked, what it found, and the show that came out of it
struct Chat: View {
  static let newest = "newest" // The last thing they asked, to scroll to

  let talk: Talk
  let coming: Coming?
  let trouble: String?
  let shows: Shows
  let sound: Sound
  let say: (_ words: String) -> Void
  let save: (Laid) async throws -> Void
  let openShow: (Show.ID) -> Void
  let throwAway: () async throws -> Void
  let back: () -> Void

  @Environment(\.em) private var em
  @Environment(\.sheetWidth) private var sheetWidth

  var body: some View {
    let reading = Reading(talk.messages, coming: coming?.message)
    let question = talk.firstQuestion
    let said = reading.said.filter { $0.id != question?.id } // That one is the title
    let laid = reading.draft.flatMap { Laid($0, before: reading.before, on: shows.all ?? []) }
    let name = laid?.now.title
    let isAllShow = name != nil && said.isEmpty // Then the paper is the show's own
    let asked = said.last { $0.isMine }?.id

    VStack(alignment: .leading, spacing: 0) {
      if isAllShow, let name {
        Corrected(was: laid?.was?.title, now: name, ink: .name, size: 1.32, lineHeight: 1.3)
          .environment(\.sheetWidth, sheetWidth - 46) // Like in Title
          .frame(maxWidth: sheetWidth - 46, alignment: .leading)
          .accessibilityAddTraits(.isHeader)
      } else {
        Title(question?.content ?? talk.name())
      }

      ForEach(said) { message in
        Said(message: message, talk: talk.id, isComing: message.id == coming?.message.id, sound: sound)
          .background(alignment: .top) { if message.id == asked { Color.clear.frame(height: 1).id(Self.newest) } }
      }

      if let laid {
        if !isAllShow, let name {
          Corrected(was: laid.was?.title, now: name, ink: .name, size: 1.15, lineHeight: 1.35)
            .padding(.top, 10)
            .accessibilityAddTraits(.isHeader)
        }
        DraftShow(
          laid: laid, isWhole: coming == nil, shows: shows, save: { try await save(laid) }, openShow: openShow
        )
      } else if reading.draft != nil, shows.all != nil {
        Fact("This show isn't on your table anymore.")
          .padding(.top, 4)
      }

      if let doing = coming?.doing {
        Fact(doing)
          .padding(.top, 4) // Where the answer's first line will be
          .onChange(of: doing, initial: true) { AccessibilityNotification.Announcement(doing).post() }
          .transition(.givesWay)
      }
      if let trouble {
        Trouble(trouble)
          .transition(.opacity)
      }

      Spacer(minLength: em)
      // It keeps its place while an answer comes, so nothing jumps
      ChatForm(talk: talk, hasShow: laid != nil, say: say, back: back, throwAway: throwAway)
        .opacity(coming == nil ? 1 : 0)
        .disabled(coming != nil)
        .accessibilityHidden(coming != nil)
    }
    .animation(.easeOut(duration: 0.4), value: coming?.doing)
    .animation(.easeOut(duration: 0.4), value: coming == nil)
  }
}

extension AnyTransition {
  // Goes quickly and comes a moment later, so two things on the same spot are never on top of each other
  static let givesWay = asymmetric(
    insertion: .opacity.animation(.easeOut(duration: 0.4).delay(0.15)),
    removal: .opacity.animation(.easeOut(duration: 0.12))
  )
}
