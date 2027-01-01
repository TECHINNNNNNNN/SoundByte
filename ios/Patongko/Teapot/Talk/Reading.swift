// A chat the way it stands on the paper: what was said, and the show that came out of it.
// The sentences that made the show aren't repeated. The paper itself shows them, with what changed crossed out.
struct Reading: Equatable {
  private(set) var said: [Message]
  private(set) var draft: Draft? // While it's rewriting a show, the rest of it stays as it was
  private(set) var before: Written? // The same new show before the last correction

  init(_ messages: [Message], coming: Message? = nil) {
    let drafts = messages.compactMap(\.draft)
    let written = drafts.last

    // Until it starts, nobody knows if the next answer is a change to the show or something else
    let isRewriting = coming.map { $0.draft != nil || written != nil && $0.content.isEmpty } ?? false
    said = messages.indices.filter { i in
      let (message, next) = (messages[i], messages.dropFirst(i + 1).first)
      if message.draft != nil || message.id == coming?.id { return false }
      return !message.isMine || (next == nil ? !isRewriting : next?.draft == nil)
    }.map { messages[$0] }

    if let coming, coming.draft == nil, !coming.content.isEmpty { said.append(coming) }

    draft = coming?.draft ?? written
    guard case .new(let now) = draft else { return }
    guard coming?.draft != nil else { // The last two that are written
      if case .new(let old) = drafts.dropLast().last, old.isSameShow(as: now) { before = old }
      return
    }

    guard case .new(let old) = written else { return }
    if now.title != old.title, now.searchQuery == nil {
      draft = written // With another name, only what it's about tells if this is still the same show
    } else if now.isSameShow(as: old) {
      (draft, before) = (.new(now.over(old)), old)
    }
  }
}
