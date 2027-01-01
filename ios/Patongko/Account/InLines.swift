import Foundation

nonisolated extension AsyncSequence where Self: Sendable, Element == UInt8 {
  // Every line as soon as it's whole. Foundation can do this too, but its `lines` also end at other signs than "\n",
  // and those can be in the middle of our JSON. The last one doesn't need a "\n".
  var inLines: AsyncThrowingStream<Data, any Error> {
    AsyncThrowingStream { lines in
      let reading = Task {
        var line = Data()
        do {
          for try await byte in self {
            if byte != UInt8(ascii: "\n") {
              line.append(byte)
            } else {
              lines.yield(line)
              line = Data()
            }
          }
          if !line.isEmpty { lines.yield(line) }
          lines.finish()
        } catch {
          lines.finish(throwing: error)
        }
      }
      lines.onTermination = { _ in reading.cancel() }
    }
  }
}
