import SwiftUI

extension ProjectionTransform {
  // Lays a flat sheet onto four corners, so the writing lies on the table like the paper under it.
  // The same sum as the website's lay.ts.
  init(lay sheet: CGSize, onto corners: [CGPoint]) {
    let (a, b, c, d) = (corners[0], corners[1], corners[2], corners[3])
    let right = CGPoint(x: b.x - c.x, y: b.y - c.y)
    let left = CGPoint(x: d.x - c.x, y: d.y - c.y)
    let rest = CGPoint(x: a.x - b.x + c.x - d.x, y: a.y - b.y + c.y - d.y)

    // How much it gets smaller towards the back, across and down
    let whole = right.x * left.y - left.x * right.y
    let across = (rest.x * left.y - left.x * rest.y) / whole
    let down = (right.x * rest.y - rest.x * right.y) / whole

    self.init()
    (m11, m12, m13) = (
      (b.x - a.x + across * b.x) / sheet.width, (b.y - a.y + across * b.y) / sheet.width, across / sheet.width
    )
    (m21, m22, m23) = (
      (d.x - a.x + down * d.x) / sheet.height, (d.y - a.y + down * d.y) / sheet.height, down / sheet.height
    )
    (m31, m32) = (a.x, a.y)
  }
}
