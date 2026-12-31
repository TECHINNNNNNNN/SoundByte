import SwiftUI

// Draws a text like a hand writes it: no letter sits exactly on the line, and a pencil skips the dips in the paper.
// The same text always comes out the same.
struct HandRenderer: TextRenderer {
  let ink: Ink
  let letter: CGFloat // The size of the font
  let closer: CGFloat // How much closer together the lines are than the font wants

  // How far the hand is off, at most: a letter's hop off the line and its size in em, and how much it leans
  private let hop = 0.03
  private let growth = 0.035
  private let lean = Angle.degrees(1.4)

  // Tails and circles may stick out
  var displayPadding: EdgeInsets {
    EdgeInsets(top: letter / 2, leading: letter / 2, bottom: letter / 2, trailing: letter / 2)
  }

  func draw(layout: Text.Layout, in context: inout GraphicsContext) {
    let all = layout.reduce(CGRect.null) { $0.union($1.typographicBounds.rect) }

    context.drawLayer { paper in
      write(layout, on: paper)
      // Takes away what the paper didn't get. A pen only runs thin here and there.
      paper.blendMode = .destinationOut
      paper.opacity = ink.isPencil ? 1 : 0.5
      paper.fill(
        Path(all.insetBy(dx: -letter, dy: -letter)),
        with: .tiledImage(Image(.grain), scale: ink.isPencil ? 1 : 4)
      )
    }
  }

  private func write(_ layout: Text.Layout, on paper: GraphicsContext) {
    var dice = Dice(seed: layout.reduce(0) { $0 + $1.reduce(0) { $0 + $1.count } })
    var drift = 0.0 // The hand slowly wanders off the line and comes back

    for (number, line) in layout.enumerated() {
      for sign in line.flatMap(signs) {
        drift = drift * 0.9 + dice.roll(hop / 2)
        let middle = CGPoint(x: sign.typographicBounds.rect.midX, y: sign.typographicBounds.origin.y)
        let up = CGFloat(number) * closer - (drift + dice.roll(hop)) * letter

        var pen = paper
        pen.translateBy(x: middle.x, y: middle.y - up)
        pen.rotate(by: lean * dice.roll(1))
        let size = 1 + dice.roll(growth)
        pen.scaleBy(x: size, y: size)
        // Twice, a little apart, makes it thicker
        for side in [-0.5, 0.5] {
          var stroke = pen
          stroke.translateBy(x: side * ink.firmness * letter - middle.x, y: -middle.y)
          stroke.draw(sign)
        }
      }
    }
  }

  // A letter together with its Thai vowels and tone marks. Those take no room of their own.
  private func signs(in run: Text.Layout.Run) -> [Text.Layout.RunSlice] {
    let starts = run.indices.filter { $0 == run.startIndex || run[$0].typographicBounds.width > letter * 0.05 }
    return zip(starts, starts.dropFirst() + [run.endIndex]).map { run[$0..<$1] }
  }
}

// Random enough for handwriting, and the same every time
private struct Dice {
  var seed: Int

  // Anything between -most and most
  mutating func roll(_ most: Double) -> Double {
    seed = (seed * 9301 + 49297) % 233280
    return (Double(seed) / 233280 - 0.5) * 2 * most
  }
}
