import CoreGraphics
import Testing
@testable import Patongko

struct BookPageTests {
  // iPhone SE, 17, 17 Pro Max: the smallest, a normal one and the biggest
  nonisolated static let screens = [
    CGSize(width: 375, height: 667), CGSize(width: 402, height: 874), CGSize(width: 440, height: 956),
  ]

  @Test(arguments: screens) func thePhotoFillsTheScreen(screen: CGSize) {
    let page = BookPage(screen: screen, keyboardTop: screen.height)
    #expect(page.top <= 0.5)
    #expect(abs(page.top + BookPage.photo.height * page.pixel - screen.height) < 0.5)
  }

  @Test(arguments: screens) func theKeyboardNeverCoversTheSeal(screen: CGSize) {
    let keyboardTop = screen.height - 336
    let page = BookPage(screen: screen, keyboardTop: keyboardTop)
    #expect(page.top + BookPage.underSeal * page.pixel <= keyboardTop + 0.5)
  }
}
