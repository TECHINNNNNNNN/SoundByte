import SwiftUI

// Draws a text like a hand writes it: no letter sits exactly on the line, and a pencil skips the dips in the paper.
// The same text always comes out the same.
struct HandRenderer: TextRenderer {
  let ink: Ink
  let letter: CGFloat // The size of the font
  let closer: CGFloat // How much closer together the lines are than the font wants
  var seed: Int? // For a text that grows. Without it the length decides how the letters sit, so all of them would move.
  var shown = Double.infinity // How many letters have come in. The newest ones are still fading.

  // How far the hand is off, at most: a letter's hop off the line and its size in em, and how much it leans
  private let hop = 0.03
  private let growth = 0.035
  private let lean = Angle.degrees(1.4)

  init(ink: Ink, letter: CGFloat, closer: CGFloat, seed: Int? = nil) {
    (self.ink, self.letter, self.closer, self.seed) = (ink, letter, closer, seed)
  }

  // Tails and circles may stick out
  var displayPadding: EdgeInsets {
    EdgeInsets(top: letter / 2, leading: letter / 2, bottom: letter / 2, trailing: letter / 2)
  }

  func draw(layout: Text.Layout, in context: inout GraphicsContext) {
    let all = layout.reduce(CGRect.null) { $0.union($1.typographicBounds.rect) }
    let hasPencil = layout.contains { $0.contains { ink(of: $0).isPencil } }
    let hasPen = layout.contains { $0.contains { !ink(of: $0).isPencil } }

    for isPencil in [hasPencil ? true : nil, hasPen ? false : nil].compactMap(\.self) {
      context.drawLayer { paper in
        write(layout, withPencil: isPencil, on: paper)
        // Takes away what the paper didn't get. A pen only runs thin here and there.
        paper.blendMode = .destinationOut
        paper.opacity = isPencil ? 1 : 0.5
        paper.fill(
          Path(all.insetBy(dx: -letter, dy: -letter)),
          with: .tiledImage(Image(.grain), scale: isPencil ? 1 : 4)
        )
      }
    }
  }

  private func ink(of run: Text.Layout.Run) -> Ink { run[Pen.self]?.ink ?? ink }

  private func write(_ layout: Text.Layout, withPencil isPencil: Bool, on paper: GraphicsContext) {
    var dice = Dice(seed: seed ?? layout.reduce(0) { $0 + $1.reduce(0) { $0 + $1.count } })
    var drift = 0.0 // The hand slowly wanders off the line and comes back
    let start = layout.first?.first?.characterIndices.first

    for (number, line) in layout.enumerated() {
      for run in line {
        let ink = ink(of: run)
        var opacity = 1.0

        for sign in signs(in: run) {
          drift = drift * 0.9 + dice.roll(hop / 2)
          let middle = CGPoint(x: sign.typographicBounds.rect.midX, y: sign.typographicBounds.origin.y)
          let up = CGFloat(number) * closer - (drift + dice.roll(hop)) * letter
          let (tilt, size) = (lean * dice.roll(1), 1 + dice.roll(growth))
          if ink.isPencil != isPencil { continue }

          if let start, let place = sign.characterIndices.first {
            opacity = min(1, max(0, (shown - Double(start.distance(to: place))) / Self.fading))
          }
          var pen = paper
          pen.opacity = opacity
          pen.translateBy(x: middle.x, y: middle.y - up)
          pen.rotate(by: tilt)
          pen.scaleBy(x: size, y: size)
          // Twice, a little apart, makes it thicker
          for side in [-0.5, 0.5] {
            var stroke = pen
            stroke.translateBy(x: side * ink.firmness * letter - middle.x, y: -middle.y)
            stroke.draw(sign)
          }
        }

        if ink.isPencil == isPencil, run[Pen.self]?.link != nil {
          var pen = paper
          pen.opacity = opacity
          underline(run.typographicBounds, up: CGFloat(number) * closer, with: ink, on: pen)
        }
      }
    }
  }

  static let fading = 8.0 // This many letters at the end are still coming in

  private func underline(_ words: Text.Layout.TypographicBounds, up: CGFloat, with ink: Ink, on paper: GraphicsContext) {
    let line = CGRect(x: words.rect.minX, y: words.origin.y - up + letter * 0.12, width: words.width, height: letter * 0.26)
    paper.stroke(
      PenStroke.underline.path(in: line), with: .color(ink.color),
      style: StrokeStyle(lineWidth: letter * 0.08, lineCap: .round)
    )
  }

  // A letter together with its Thai vowels and tone marks. Those take no room of their own.
  private func signs(in run: Text.Layout.Run) -> [Text.Layout.RunSlice] {
    let starts = run.indices.filter { $0 == run.startIndex || run[$0].typographicBounds.width > letter * 0.05 }
    return zip(starts, starts.dropFirst() + [run.endIndex]).map { run[$0..<$1] }
  }
}

// For words in a text that are written with something else, or that you can press
struct Pen: TextAttribute {
  let ink: Ink
  var link: URL?
}

// For a text that's still being written. Its new letters fade in.
struct GrowingRenderer: TextRenderer {
  var hand: HandRenderer

  var animatableData: Double {
    get { hand.shown }
    set { hand.shown = newValue }
  }

  var displayPadding: EdgeInsets { hand.displayPadding }

  func draw(layout: Text.Layout, in context: inout GraphicsContext) {
    hand.draw(layout: layout, in: &context)
  }
}

// Random enough for handwriting, and the same every time
nonisolated struct Dice {
  var seed: Int

  // Anything between -most and most
  mutating func roll(_ most: Double) -> Double {
    seed = (seed * 9301 + 49297) % 233280
    return (Double(seed) / 233280 - 0.5) * 2 * most
  }
}
