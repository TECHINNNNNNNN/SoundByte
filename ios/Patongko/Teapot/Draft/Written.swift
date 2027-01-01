import Foundation

// A show in the words of the teapot. What's nil isn't written yet, and in a change it's what stays the same.
struct Written: Equatable {
  var title: String?
  var searchQuery: String? // What it's about
  var mood: String?
  var language: String?
  var hosts: String?
  var frequency: String?
  var weekday: String? // Like "monday". Empty when any day is fine
  var time: String? // Like "07:00". Empty when the first one comes right away
  var audioLength: Int? // Minutes
  var isActive: Bool?
}

extension Written {
  // A show that's on the table
  init(_ show: Show) {
    self.init(
      title: show.title, searchQuery: show.searchQuery, mood: show.mood, language: show.language, hosts: show.hosts,
      frequency: show.frequency, weekday: show.frequency == "weekly" ? show.nextWeekday ?? "" : "",
      // Without a date it starts when they confirm their email, and that sets the time
      time: show.nextGenerationAt == nil ? "" : String(format: "%02d:%02d", show.preferredHour, show.preferredMinute),
      audioLength: show.audioLength, isActive: show.isActive
    )
  }

  // This written over another one. Where this says nothing, the other one still counts.
  func over(_ old: Written) -> Written {
    Written(
      title: title ?? old.title, searchQuery: searchQuery ?? old.searchQuery, mood: mood ?? old.mood,
      language: language ?? old.language, hosts: hosts ?? old.hosts, frequency: frequency ?? old.frequency,
      weekday: weekday ?? old.weekday, time: time ?? old.time, audioLength: audioLength ?? old.audioLength,
      isActive: isActive ?? old.isActive
    )
  }

  // A correction changes the name or what it's about. When both are different, like "and one about chess", it's
  // another show.
  func isSameShow(as other: Written) -> Bool {
    title == other.title || searchQuery == other.searchQuery
  }

  // "07:30" as 7 and 30
  var clock: (hour: Int, minute: Int)? {
    let parts = (time ?? "").split(separator: ":").compactMap { Int($0) }
    return parts.count == 2 ? (parts[0], parts[1]) : nil
  }

  // The lines under the name. What isn't written yet is left out, so a line can be empty.
  var lines: [String] {
    let day = frequency == "weekly" ? weekday.flatMap { $0.isEmpty ? nil : $0.capitalized } : nil
    let often = day ?? frequency.flatMap(Options.frequencies.name)
    let plan = time.flatMap { time in often.map { time.isEmpty ? "Every \($0)" : "Every \($0) at \(time)" } }

    func line(_ parts: String?...) -> String { parts.compactMap(\.self).joined(separator: ", ") }
    return [
      line(
        mood.flatMap(Options.moods.name), language.flatMap(Options.languages.name),
        hosts == "street" ? "street voices" : nil
      ),
      line(plan, audioLength.map { "\($0) minutes" }),
      isActive == false ? "Paused" : plan != nil && time == "" ? "The first one right away" : "",
    ]
  }
}

extension Show {
  // The day of its next episode, where the show is made for. That can be another day than here.
  fileprivate var nextWeekday: String? {
    guard let nextGenerationAt, let zone = TimeZone(identifier: timezone) else { return nil }
    var calendar = Calendar(identifier: .gregorian)
    calendar.timeZone = zone
    let days = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"]
    return days[calendar.component(.weekday, from: nextGenerationAt) - 1]
  }
}
