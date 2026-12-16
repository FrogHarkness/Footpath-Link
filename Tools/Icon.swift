import AppKit
import Foundation

let base = URL(fileURLWithPath: "build/AppIcon.iconset")
try FileManager.default.createDirectory(at: base, withIntermediateDirectories: true)
for n in [16, 32, 128, 256, 512] {
  for r in [1, 2] {
    let p = n * r
    let rep = NSBitmapImageRep(
      bitmapDataPlanes: nil, pixelsWide: p, pixelsHigh: p, bitsPerSample: 8, samplesPerPixel: 4,
      hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
    NSGraphicsContext.saveGraphicsState()
    let ctx = NSGraphicsContext(bitmapImageRep: rep)!
    NSGraphicsContext.current = ctx
    ctx.cgContext.scaleBy(x: Double(p) / 1024.0, y: Double(p) / 1024.0)
    let box = NSRect(x: 78, y: 78, width: 868, height: 868)
    let bg = NSBezierPath(roundedRect: box, xRadius: 195, yRadius: 195)
    NSGradient(
      starting: NSColor(srgbRed: 0.04, green: 0.17, blue: 0.15, alpha: 1),
      ending: NSColor(srgbRed: 0.09, green: 0.32, blue: 0.27, alpha: 1))!.draw(in: bg, angle: 65)
    ctx.cgContext.translateBy(x: 512, y: 512)
    ctx.cgContext.rotate(by: 0.58)
    let oval = NSBezierPath(
      roundedRect: NSRect(x: -323, y: -186, width: 646, height: 372), xRadius: 186, yRadius: 186)
    NSColor(srgbRed: 0.74, green: 0.99, blue: 0.50, alpha: 1).setStroke()
    oval.lineWidth = 84
    oval.stroke()
    let stripe = NSBezierPath()
    stripe.move(to: NSPoint(x: -136, y: 0))
    stripe.line(to: NSPoint(x: 136, y: 0))
    stripe.lineWidth = 78
    stripe.lineCapStyle = .round
    stripe.stroke()
    NSGraphicsContext.restoreGraphicsState()
    try rep.representation(using: .png, properties: [:])!.write(
      to: base.appendingPathComponent("icon_\(n)x\(n)" + (r == 2 ? "@2x" : "") + ".png"))
  }
}
