import SwiftUI

// A time to pick, and whose clock it's on
struct TimeBox: View {
  let label: String
  let timeZone: String // Like "Asia/Bangkok"
  @Binding var hour: Int
  @Binding var minute: Int

  @Environment(\.em) private var em
  @State private var isPicking = false

  var body: some View {
    LabeledLine(label: label) {
      HStack(spacing: em * 0.6) {
        Button { isPicking = true } label: {
          Hand(words, .blue)
            .underlined(.blue)
            .frame(height: TickBox.height)
        }
        .buttonStyle(Pressed())
        .accessibilityLabel("\(label) \(words)")
        .popover(isPresented: $isPicking) { wheel }
        Hand("\(city) time", .pencil, size: 0.92)
      }
    }
  }

  private var wheel: some View {
    DatePicker(label, selection: time, displayedComponents: .hourAndMinute)
      .datePickerStyle(.wheel)
      .labelsHidden()
      .environment(\.calendar, Self.calendar)
      .environment(\.timeZone, Self.calendar.timeZone)
      .environment(\.locale, Locale(identifier: "en_GB")) // 24 hours, like everywhere in the app
      .frame(width: 210, height: 170)
      .presentationCompactAdaptation(.popover)
  }

  private var words: String { String(format: "%02d:%02d", hour, minute) }

  private var city: String {
    timeZone.split(separator: "/").last.map(String.init)?.replacing("_", with: " ") ?? timeZone
  }

  // The wheel wants a whole date. This is one without summer time, and only its hour and minute count.
  private var time: Binding<Date> {
    Binding {
      Self.calendar.date(from: DateComponents(year: 2001, hour: hour, minute: minute))!
    } set: { date in
      hour = Self.calendar.component(.hour, from: date)
      minute = Self.calendar.component(.minute, from: date)
    }
  }

  private static let calendar = {
    var calendar = Calendar(identifier: .gregorian)
    calendar.timeZone = .gmt
    return calendar
  }()
}
