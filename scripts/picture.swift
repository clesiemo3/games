// Turns an SVG into a PNG of an exact size, drawn by Safari's engine (Mac only).
//   swift scripts/picture.swift in.svg out.png 1200 630 [6]
// The last number is optional: round each colour to a multiple of it. Nobody sees 6, and the file is much smaller.
import AppKit
import WebKit

var args = CommandLine.arguments
let round = args.count == 6 ? Int(args.removeLast()) ?? 1 : 1
let w = args.count == 5 ? Int(args[3]) ?? 0 : 0, h = args.count == 5 ? Int(args[4]) ?? 0 : 0
let svg = args.count == 5 ? (try? String(contentsOfFile: args[1], encoding: .utf8)) ?? "" : ""
if w < 1 || h < 1 || svg.isEmpty { print("Usage: picture.swift in.svg out.png width height"); exit(2) }
class Painter: NSObject, WKNavigationDelegate {
  func webView(_ view: WKWebView, didFinish n: WKNavigation!) {
    Task { @MainActor in
      try? await Task.sleep(for: .milliseconds(400))
      guard let shot = try? await view.takeSnapshot(configuration: nil),
        let page = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: w, pixelsHigh: h, bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)
      else { print("Could not draw the picture"); exit(1) }
      NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: page)
      NSGraphicsContext.current?.imageInterpolation = .high
      shot.draw(in: NSRect(x: 0, y: 0, width: w, height: h))
      NSGraphicsContext.current?.flushGraphics()
      if round > 1, let dots = page.bitmapData { for i in 0..<(page.bytesPerRow * h) where i % 4 < 3 { dots[i] = UInt8(min(255, (Int(dots[i]) + round / 2) / round * round)) } }
      do { try page.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: args[2])) } catch { print(error); exit(1) }
      exit(0)
    }
  }
}
let app = NSApplication.shared, painter = Painter(), frame = NSRect(x: 0, y: 0, width: w, height: h)
let view = WKWebView(frame: frame), window = NSWindow(contentRect: frame, styleMask: .borderless, backing: .buffered, defer: false)
window.contentView = view
view.navigationDelegate = painter
view.loadHTMLString("<style>body{margin:0;overflow:hidden}svg{display:block}</style>" + svg, baseURL: nil)
app.run()
