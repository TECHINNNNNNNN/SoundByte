import CoreGraphics
import Testing
@testable import Patongko

struct TablePageTests {
  // iPhone SE, 17, 17 Pro Max: the smallest, a normal one and the biggest
  nonisolated static let screens = [
    CGSize(width: 375, height: 667), CGSize(width: 402, height: 874), CGSize(width: 440, height: 956),
  ]

  @Test(arguments: screens) func theTableFillsTheScreenFromSideToSide(screen: CGSize) {
    let page = TablePage(screen: screen)
    #expect(page.left <= 0.01)
    #expect(page.left + page.size.width >= screen.width - 0.01)
    #expect(abs(page.top + page.size.height - screen.height) < 0.01)
  }

  @Test(arguments: screens) func nothingYouNeedIsCutOff(screen: CGSize) {
    let page = TablePage(screen: screen)
    #expect(page.left + TablePage.spare * page.pixel >= -0.01)
  }

  @Test(arguments: screens) func theWallReachesTheTop(screen: CGSize) {
    let page = TablePage(screen: screen)
    #expect(page.top <= 640 * page.pixel) // The extra piece of wall is this high
  }
}
