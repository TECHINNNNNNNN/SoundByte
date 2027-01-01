// What the paper says about a show, next to what it said before. What's different is crossed out.
struct Laid {
  let now: Written
  var was: Written?
  var show: Show? // The one on the table that this changes. A new one doesn't have it yet.
}

extension Laid {
  // A change lies next to the show as it is on the table now, so once it's saved there's nothing left to cross out.
  // Nil when that show isn't there.
  init?(_ draft: Draft, before: Written?, on table: [Show]) {
    switch draft {
    case .new(let written):
      self.init(now: written, was: before)
    case .change(let id, let change):
      guard let show = table.first(where: { $0.id == id }) else { return nil }
      let was = Written(show)
      self.init(now: change.over(was), was: was, show: show)
    }
  }

  // What saving it would change. Nil for a new show.
  var change: Change? {
    was.flatMap { was in show.map { _ in Change(from: was, to: now) } }
  }
}
