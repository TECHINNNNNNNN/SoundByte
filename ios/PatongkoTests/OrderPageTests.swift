import SwiftUI
import Testing
@testable import Patongko

struct OrderPageTests {
  @Test(arguments: [nil, 0, 1]) func everythingFitsOnThePage(count: Int?) {
    let place = Place.orderBook
    let page = OrderPage(count: count)
      .environment(\.em, place.writing)
      .environment(\.sheetWidth, place.size.width)
    let size = UIHostingController(rootView: page).sizeThatFits(in: CGSize(width: place.size.width, height: 9999))
    #expect(size.height <= place.size.height)
  }
}
