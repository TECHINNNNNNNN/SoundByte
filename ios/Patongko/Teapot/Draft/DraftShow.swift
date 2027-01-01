import SwiftUI

// A show, or a change to one, that the teapot wrote down for you. Its lines come one by one, as fast as they're really
// written. Only your own press makes it real.
struct DraftShow: View {
  let laid: Laid
  let isWhole: Bool // Nothing is being written anymore, so they can press the button
  let shows: Shows
  let save: () async throws -> Void
  let openShow: (Show.ID) -> Void

  @Environment(\.em) private var em
  @Environment(Profile.self) private var profile
  @State private var isBusy = false
  @State private var trouble = ""

  var body: some View {
    let lines = laid.now.lines

    VStack(alignment: .leading, spacing: 0) {
      if let about = laid.now.searchQuery {
        Corrected(was: laid.was?.searchQuery, now: about, ink: .pencil)
          .padding(EdgeInsets(top: 6, leading: 0, bottom: 14, trailing: 0))
      }
      ForEach(lines.indices, id: \.self) { i in
        Corrected(was: before?[i], now: lines[i], ink: .pencil)
          // The empty ones wait for their words, so nothing on the paper moves while it's being written
          .frame(minHeight: em * 1.4, alignment: .topLeading)
          .padding(.vertical, 2)
      }
      if !trouble.isEmpty {
        Trouble(trouble)
          .transition(.opacity)
      }
      if isWhole {
        button
          .padding(.top, em * 0.6)
          .transition(.givesWay)
      }
    }
    .animation(.easeOut(duration: 0.25), value: trouble)
    .animation(.easeOut(duration: 0.4), value: isWhole)
    .onChange(of: isWhole) { trouble = "" } // They asked for something else, so it's about that now
  }

  @ViewBuilder private var button: some View {
    if let onTable {
      Answer(words: "It's on your table") { openShow(onTable) }
    } else {
      SendButton(name: laid.change?.button ?? "Order this show", isSending: isBusy, send: press)
    }
  }

  private var onTable: Show.ID? {
    if let change = laid.change { return change.isEmpty ? laid.show?.id : nil }
    return shows.all?.first { $0.title == laid.now.title && $0.searchQuery == laid.now.searchQuery }?.id
  }

  private var before: [String]? {
    guard var lines = laid.was?.lines else { return nil }
    // Pausing crosses out the day it would have come
    if let show = laid.show, show.progress == nil, laid.change?.isActive == false {
      lines[2] = show.next(emailConfirmed: profile.emailConfirmed)
    }
    return lines
  }

  private func press() {
    trouble = ""
    isBusy = true
    Task {
      do {
        try await save()
      } catch {
        trouble = error.localizedDescription
      }
      isBusy = false
    }
  }
}
