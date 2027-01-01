import SwiftUI

// The handwritten words that bring you to the other page, or to the paper for a forgotten password
struct BookLinks: View {
  let isNew: Bool
  let turn: () -> Void
  let forget: () -> Void

  var body: some View {
    if isNew {
      BookLink(
        name: "Already in the book? Log in",
        place: CGRect(x: 880, y: 2925, width: 370, height: 165),
        line: CGRect(x: 955, y: 3008, width: 211, height: 0),
        press: turn
      )
    } else {
      BookLink(
        name: "Forgot password?",
        place: CGRect(x: 670, y: 2238, width: 570, height: 115),
        line: CGRect(x: 708, y: 2334, width: 437, height: 0),
        press: forget
      )
      BookLink(
        name: "New here? Sign up",
        place: CGRect(x: 580, y: 2925, width: 400, height: 165),
        line: CGRect(x: 656, y: 3006, width: 255, height: 0),
        press: turn
      )
    }
  }
}
