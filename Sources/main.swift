import Cocoa
import CryptoKit
import UniformTypeIdentifiers
import WebKit

let fm = FileManager.default
let settings = UserDefaults.standard
let support = fm.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
let archives = support.appendingPathComponent("Footpath Link/Archives", isDirectory: true)

final class App: NSObject, NSApplicationDelegate, WKScriptMessageHandler, WKNavigationDelegate {
  var window: NSWindow!
  var web: WKWebView!
  var reader: PodReader?
  var generating = false
  var loaded = false
  let bundle = Bundle.main
  lazy var page = bundle.url(forResource: "index", withExtension: "html")!
  lazy var languages =
    try! JSONSerialization.jsonObject(
      with: Data(
        contentsOf: bundle.url(
          forResource: "strings", withExtension: "json")!)) as! [String: [String: String]]
  func applicationDidFinishLaunching(_ note: Notification) {
    signal(SIGPIPE, SIG_IGN)
    let items = NSMenu()
    let appMenu = NSMenu()
    let quit = NSMenuItem(
      title: "Quit Footpath Link", action: #selector(NSApplication.terminate(_:)),
      keyEquivalent: "q")
    appMenu.addItem(quit)
    items.addItem(withTitle: "Footpath Link", action: nil, keyEquivalent: "").submenu = appMenu
    let edit = NSMenu(title: "Edit")
    for (name, action, shortcut) in [
      ("Cut", "cut:", "x"), ("Copy", "copy:", "c"), ("Paste", "paste:", "v"),
      ("Select All", "selectAll:", "a"),
    ] {
      edit.addItem(withTitle: name, action: NSSelectorFromString(action), keyEquivalent: shortcut)
    }
    items.addItem(withTitle: "Edit", action: nil, keyEquivalent: "").submenu = edit
    NSApp.mainMenu = items
    let cfg = WKWebViewConfiguration()
    cfg.websiteDataStore = .nonPersistent()
    cfg.userContentController.add(self, name: "link")
    web = LinkView(frame: .zero, configuration: cfg)
    web.navigationDelegate = self
    web.allowsMagnification = true
    window = NSWindow(
      contentRect: NSRect(x: 0, y: 0, width: 1100, height: 810),
      styleMask: [.titled, .closable, .miniaturizable, .resizable], backing: .buffered, defer: false
    )
    window.minSize = NSSize(width: 690, height: 560)
    window.title = "Footpath Link"
    window.contentView = web
    window.center()
    window.makeKeyAndOrderFront(nil)
    NSApp.activate(ignoringOtherApps: true)
    web.loadFileURL(page, allowingReadAccessTo: page)
  }
  func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }
  func applicationWillTerminate(_ notification: Notification) { reader?.finish("stop") }
  func webView(
    _ view: WKWebView, decidePolicyFor action: WKNavigationAction,
    decisionHandler: @escaping (WKNavigationActionPolicy) -> Void
  ) {
    decisionHandler(
      action.request.url?.standardizedFileURL == page.standardizedFileURL && !loaded
        ? .allow : .cancel)
  }
  func webView(_ view: WKWebView, didFinish navigation: WKNavigation!) {
    loaded = true
    event(
      "init",
      [
        "lang": settings.string(forKey: "lang") ?? "",
        "pod": settings.string(forKey: "pod") ?? "",
        "provider": settings.string(forKey: "provider") ?? "codex",
        "model": settings.string(forKey: "model") ?? "gpt-5-mini",
        "studies": settings.dictionary(forKey: "studyProfiles") as? [String: String] ?? [:],
        "latest": fm.fileExists(atPath: latest.path),
      ])
  }
  var latest: URL { support.appendingPathComponent("RunLab/最新跑步/逐点记录.csv") }
  func event(_ key: String, _ data: Any = "") {
    web.callAsyncJavaScript(
      "window.receive(key, value)", arguments: ["key": key, "value": data],
      in: nil, in: .page, completionHandler: nil)
  }
  func folder() throws {
    try fm.createDirectory(
      at: archives, withIntermediateDirectories: true, attributes: [.posixPermissions: 0o700])
  }
  func load(_ url: URL, csv: Bool) {
    do {
      let size = try url.resourceValues(forKeys: [.fileSizeKey]).fileSize ?? 0
      guard size > 0, size <= (csv ? 24 : 64) * 1024 * 1024 else {
        event("error", "large")
        return
      }
      let raw = try Data(contentsOf: url)
      if csv {
        guard let s = String(data: raw, encoding: .utf8) else {
          event("error", "badCsv")
          return
        }
        event("csv", s)
      } else {
        event("data", raw.base64EncodedString())
      }
    } catch { event("error", "io") }
  }
  func pick(_ csv: Bool) {
    let panel = NSOpenPanel()
    panel.allowedContentTypes = [
      csv ? .commaSeparatedText : UTType(filenameExtension: "footdata") ?? .data
    ]
    if !csv && fm.fileExists(atPath: archives.path) { panel.directoryURL = archives }
    if panel.runModal() == .OK, let url = panel.url { load(url, csv: csv) }
  }
  func save(_ name: String, _ content: String) {
    let panel = NSSavePanel()
    panel.nameFieldStringValue = name
    if panel.runModal() == .OK, let file = panel.url {
      do {
        try content.write(to: file, atomically: true, encoding: .utf8)
        event("status", "saved")
      } catch { event("error", "io") }
    }
  }
  func start(_ raw: String) {
    guard let id = Int(raw), (1...65535).contains(id) else {
      event("error", "badId")
      return
    }
    do { try folder() } catch {
      event("error", "io")
      return
    }
    settings.set(String(id), forKey: "pod")
    reader = PodReader(
      id: id,
      status: { [weak self] k, n in
        self?.event("reading", ["msg": k, "bytes": n])
      },
      completion: { [weak self] key, data, ok in
        guard let self = self else { return }
        self.reader = nil
        self.event("stopped", key)
        if data.isEmpty { return }
        let date = ISO8601DateFormatter().string(from: Date()).replacingOccurrences(
          of: ":", with: "-")
        let path = archives.appendingPathComponent(
          "Footpath-" + date + "-" + UUID().uuidString.prefix(6)
        )
        .appendingPathExtension(ok ? "footdata" : "partial")
        do {
          try data.write(to: path, options: .withoutOverwriting)
          guard SHA256.hash(data: data) == SHA256.hash(data: try Data(contentsOf: path)) else {
            self.event("error", "io")
            return
          }
          if ok { self.event("data", data.base64EncodedString()) }
        } catch {
          self.event("error", "io")
          let retry = NSSavePanel()
          retry.nameFieldStringValue = path.lastPathComponent
          if retry.runModal() == .OK, let url = retry.url {
            do {
              try data.write(to: url, options: .atomic)
              self.event("status", "saved")
            } catch { self.event("error", "io") }
          }
        }
      })
    reader?.start()
  }
  func coach(_ msg: [String: Any], _ lang: String) {
    guard let summary = Snapshot.sanitized(msg["summary"] as Any? ?? ""),
      let provider = msg["provider"] as? String, ["api", "codex"].contains(provider)
    else {
      event("error", "insufficient")
      return
    }
    let input = Coach.prompt(summary, lang)
    let labels = languages[lang]!
    let modal = NSAlert()
    let field = NSSecureTextField(frame: NSRect(x: 0, y: 0, width: 360, height: 28))
    modal.messageText = provider == "api" ? "OpenAI API" : "Codex CLI"
    modal.informativeText = labels[provider + "Help"]! + "\n\n" + labels["private"]!
    if provider == "api" {
      field.placeholderString = "OpenAI API Key"
      modal.accessoryView = field
      modal.window.initialFirstResponder = field
    }
    modal.addButton(withTitle: labels["ask"]!)
    modal.addButton(withTitle: labels["cancel"]!).keyEquivalent = "\u{1b}"
    guard modal.runModal() == .alertFirstButtonReturn else {
      event("cancel")
      return
    }
    generating = true
    let done: (String?) -> Void = { [weak self] result in
      DispatchQueue.main.async {
        self?.generating = false
        if let result = result {
          self?.event("reply", result)
        } else {
          self?.event("error", provider == "api" ? "apiFail" : "cliFail")
        }
      }
    }
    if provider == "api" {
      let key = field.stringValue.trimmingCharacters(in: .whitespacesAndNewlines)
      field.stringValue = ""
      Coach.api(key: key, model: msg["model"] as? String ?? "", input: input, done: done)
    } else {
      DispatchQueue.global(qos: .userInitiated).async { done(Coach.cli(input)) }
    }
  }
  func userContentController(
    _ controller: WKUserContentController, didReceive message: WKScriptMessage
  ) {
    guard message.frameInfo.isMainFrame, loaded,
      web.url?.standardizedFileURL == page.standardizedFileURL,
      let m = message.body as? [String: Any], let action = m["action"] as? String
    else { return }
    let lang = (m["lang"] as? String).flatMap { Coach.languages[$0] == nil ? nil : $0 } ?? "en"
    if action == "stop" {
      reader?.finish("stop")
      return
    }
    guard !generating && reader == nil else { return }
    switch action {
    case "study":
      guard let key = m["key"] as? String, Int(key) != nil, let value = m["value"] as? String,
        value.utf8.count < 4096
      else { return }
      var profiles = settings.dictionary(forKey: "studyProfiles") as? [String: String] ?? [:]
      profiles[key] = value
      settings.set(profiles, forKey: "studyProfiles")
    case "settings":
      settings.set(lang, forKey: "lang")
      settings.set(m["provider"] as? String == "api" ? "api" : "codex", forKey: "provider")
      if let model = m["model"] as? String,
        model.range(of: "^[A-Za-z0-9_.:-]{1,100}$", options: .regularExpression) != nil
      {
        settings.set(model, forKey: "model")
      }
    case "open": pick(false)
    case "csv": pick(true)
    case "reference":
      let panel = NSOpenPanel()
      panel.allowedContentTypes = [.commaSeparatedText]
      if panel.runModal() == .OK, let url = panel.url {
        guard let size = try? url.resourceValues(forKeys: [.fileSizeKey]).fileSize,
          size <= 256 * 1024, let csv = try? String(contentsOf: url, encoding: .utf8)
        else {
          event("refCSV", "")
          return
        }
        event("refCSV", csv)
      }
    case "latest": load(latest, csv: true)
    case "folder":
      do {
        try folder()
        NSWorkspace.shared.open(archives)
      } catch { event("error", "io") }
    case "read": start(m["id"] as? String ?? "")
    case "coach": coach(m, lang)
    case "report":
      guard let payload = m["payload"] as? String,
        let html = try? String(contentsOf: page, encoding: .utf8)
      else {
        event("error", "io")
        return
      }
      let encoded = Data(payload.utf8).base64EncodedString()
      save(
        "Footpath.html",
        html.replacingOccurrences(
          of: "<!--REPORT-->", with: "<template id=\"archive\">\(encoded)</template>"))
    case "export":
      if let body = m["body"] as? String, let file = m["file"] as? String,
        ["cycle", "cycles", "samples", "contact100", "segments"].contains(file)
      {
        save(file + ".csv", body)
      }
    default: break
    }
  }
}

final class LinkView: WKWebView {
  override func performKeyEquivalent(with event: NSEvent) -> Bool {
    if event.modifierFlags.intersection(.deviceIndependentFlagsMask) == .command {
      let actions = ["a": "selectAll:", "v": "paste:", "c": "copy:", "x": "cut:"]
      if let action = actions[event.charactersIgnoringModifiers ?? ""] {
        return NSApp.sendAction(NSSelectorFromString(action), to: nil, from: self)
      }
    }
    return super.performKeyEquivalent(with: event)
  }
}
umask(0o077)
let app = NSApplication.shared
app.setActivationPolicy(.regular)
let delegate = App()
app.delegate = delegate
app.run()
