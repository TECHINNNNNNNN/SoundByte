import SwiftUI

// One chat on a whole sheet that scrolls. While an answer comes, it follows until your question is at the top, so you
// can read without the words moving. Once you scroll yourself, it stays where you put it.
struct ChatPaper: View {
  let id: Talk.ID
  let talks: Talks
  let shows: Shows
  let sound: Sound
  let save: (Laid) async throws -> Void
  let openShow: (Show.ID) -> Void
  let throwAway: () async throws -> Void
  let back: () -> Void

  @State private var isFollowing = true
  @State private var keyboard: CGFloat = 0 // How much of the paper it covers

  var body: some View {
    GeometryReader { room in
      ScrollViewReader { paper in
        ScrollView {
          writing
            .frame(maxWidth: .infinity, minHeight: room.size.height - 2 * SoftEdges.height, alignment: .topLeading)
            .background { Color.clear.contentShape(Rectangle()).onTapGesture(perform: closeKeyboard) }
            .onGeometryChange(for: CGFloat.self, of: \.size.height) { _ in follow(on: paper) }
        }
        .scrollIndicators(.hidden)
        .scrollDismissesKeyboard(.interactively)
        // Whoever is at the end stays there when a line is added, like "Can't connect"
        .defaultScrollAnchor(talks.coming[id] == nil ? .bottom : nil, for: .sizeChanges)
        // Only after it got shorter or longer, or it would scroll to where things were before
        .onGeometryChange(for: CGFloat.self, of: \.size.height) { _ in follow(on: paper) }
        .padding(.bottom, keyboard)
        .softEdges(aroundCross: true) // After the padding, so what's under the keyboard is still there when it goes
        .padding(.top, -SoftEdges.height) // So the title is where it is on every other paper
        .onScrollPhaseChange { _, phase in
          if phase == .interacting { isFollowing = false }
        }
        .onKeyboardMove { top in
          let covered = max(0, room.frame(in: .global).maxY - top)
          // At once when it opens, because scrolling to the box goes by the new size
          withAnimation(covered > keyboard ? nil : .easeOut(duration: 0.25)) { keyboard = covered }
        }
      }
    }
    .task { await talks.open(id) }
  }

  @ViewBuilder private var writing: some View {
    if let talk = talks[id] {
      Chat(
        talk: talk, coming: talks.coming[id], trouble: talks.trouble[id], shows: shows, sound: sound, say: say,
        save: save, openShow: openShow, throwAway: throwAway, back: back
      )
    } else {
      VStack(alignment: .leading, spacing: 0) {
        Title(talks.trouble[id] ?? talks.earlier.first { $0.id == id }?.name() ?? "One moment")
        Spacer()
        HStack(spacing: 0) {
          if talks.trouble[id] != nil {
            Tool(drawing: .again, name: "Try again") { Task { await talks.open(id) } }
          }
          Tool(drawing: .back, name: "Ask something else", action: back)
        }
      }
    }
  }

  private func say(_ words: String) {
    isFollowing = true
    talks.say(words, in: id, wantsPodcast: words == Talks.podcast)
  }

  private func follow(on paper: ScrollViewProxy) {
    withAnimation(.easeOut(duration: 0.3)) {
      if keyboard > 0 {
        paper.scrollTo(ChatForm.box, anchor: .bottom)
      } else if isFollowing, talks.coming[id] != nil {
        paper.scrollTo(Chat.newest, anchor: .top)
      }
    }
  }
}
