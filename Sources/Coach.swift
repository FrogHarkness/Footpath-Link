import Foundation

// JSON round trip drops all unrecognized fields before the network boundary.
struct Snapshot: Codable {
  struct Stats: Codable {
    let n: Int
    let speed_m_s, power_W, estimated_spm: Double
    let estimated_ranges_cm: [Double]
    let cadence_spm, ground_ms, body_vertical_cm: Double?
  }
  struct Comparison: Codable {
    let m_s: [Double]
    let early, late: Stats
  }
  struct ContactGroup: Codable {
    let n: Int
    let speed_m_s, range_mm, end_iqr_mm: Double
  }
  struct ContactComparison: Codable {
    let start_offset_ms, manual_split: Int
    let earlier, later: ContactGroup
    let delta_at_0_20_40_ms: [Double]
  }
  let contact100: ContactComparison?
  let cycle_count: Int
  let comparisons: [Comparison]

  static func sanitized(_ json: Any) -> String? {
    guard JSONSerialization.isValidJSONObject(json),
      let data = try? JSONSerialization.data(withJSONObject: json),
      data.count < 16384,
      let s = try? JSONDecoder().decode(Snapshot.self, from: data),
      (1...24000).contains(s.cycle_count), (1...6).contains(s.comparisons.count),
      s.comparisons.allSatisfy({ pair in
        pair.m_s.count == 2
          && [pair.early, pair.late].allSatisfy {
            $0.estimated_ranges_cm.count == 3 && $0.n >= 5 && $0.n <= s.cycle_count
          }
      })
    else { return nil }
    if let c = s.contact100 {
      guard (0...40).contains(c.start_offset_ms), (0...1).contains(c.manual_split),
        c.delta_at_0_20_40_ms.count == 3,
        [c.earlier, c.later].allSatisfy({
          $0.n >= 5 && $0.n <= s.cycle_count && $0.range_mm >= 0 && $0.end_iqr_mm >= 0
        }),
        abs(c.earlier.speed_m_s - c.later.speed_m_s) <= 0.051
      else { return nil }
    }
    let encoder = JSONEncoder()
    encoder.outputFormatting = [.sortedKeys]
    guard let clean = try? encoder.encode(s) else { return nil }
    return String(data: clean, encoding: .utf8)
  }
}

final class NoRedirect: NSObject, URLSessionTaskDelegate {
  func urlSession(
    _ session: URLSession, task: URLSessionTask,
    willPerformHTTPRedirection response: HTTPURLResponse,
    newRequest request: URLRequest,
    completionHandler: @escaping (URLRequest?) -> Void
  ) {
    completionHandler(nil)
  }
}

enum Coach {
  static let languages = [
    "en": "English", "ja": "Japanese", "ko": "Korean", "fr": "French",
    "es": "Spanish", "zh-Hant": "Traditional Chinese", "zh-Hans": "Simplified Chinese",
  ]
  static func prompt(_ summary: String, _ language: String) -> String {
    let target = languages[language] ?? "English"
    return """
      Write a concise post-run note in \(target) in plain text. No tools, commands, files or web.
      Use only the following numeric summaries from one running pod. Each speed band in m/s
      compares medians for earlier and later sampled cycles. They need not be consecutive.
      Estimated ranges in cm are fore-aft, lateral, vertical after removing mean motion.
      Mention sample counts, one matched-speed observation with units and uncertainty,
      one optional cue and a short comfortable same-speed comparison for next time.
      Explain how to check whether the cue feels easier on another day. Compare effort
      at constant speed, incline and shoes. Pod power and foot motion do not measure oxygen
      cost. Distinguish foot height from body bounce. Never rate efficiency from a trace.
      If little changed, say so. Avoid medical advice, injury claims, pronation or symmetry
      judgments, forced cadence targets and conclusions about unmeasured body parts.
      If present, contact100 compares lateral pod range and endpoint IQR in the first
      100 ms after estimated contact. Mention when later minus earlier changes sign at
      alternate offsets. A manual split marks perceived fatigue only. Never infer fatigue,
      ankle stability, or actual touchdown timing from these numbers.
      Up to 120 words or 260 CJK characters. No Markdown.
      \(summary)
      """
  }

  static func request(key: String, model: String, input: String) throws -> URLRequest {
    var r = URLRequest(url: URL(string: "https://api.openai.com/v1/responses")!)
    r.httpMethod = "POST"
    r.timeoutInterval = 100
    r.setValue("Bearer " + key, forHTTPHeaderField: "Authorization")
    r.setValue("application/json", forHTTPHeaderField: "Content-Type")
    r.httpBody = try JSONSerialization.data(withJSONObject: [
      "input": input, "model": model, "store": false, "max_output_tokens": 3000,
    ])
    return r
  }

  static func decode(_ data: Data) -> String? {
    guard let obj = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
      obj["status"] as? String == "completed",
      let outputs = obj["output"] as? [[String: Any]]
    else { return nil }
    let notes = outputs.flatMap { $0["content"] as? [[String: Any]] ?? [] }
      .filter { $0["type"] as? String == "output_text" }.compactMap { $0["text"] as? String }
    return normalized(notes.joined(separator: "\n"))
  }

  static func normalized(_ value: String) -> String? {
    let trimmed = value.trimmingCharacters(in: .whitespacesAndNewlines)
    return (1...5000).contains(trimmed.count) ? trimmed : nil
  }

  static func api(key: String, model: String, input: String, done: @escaping (String?) -> Void) {
    guard key.rangeOfCharacter(from: .whitespacesAndNewlines) == nil, !key.isEmpty,
      model.range(of: "^[A-Za-z0-9_.:-]{1,100}$", options: .regularExpression) != nil,
      let req = try? request(key: key, model: model, input: input)
    else {
      done(nil)
      return
    }
    let config = URLSessionConfiguration.ephemeral
    config.httpCookieStorage = nil
    config.urlCache = nil
    config.urlCredentialStorage = nil
    config.timeoutIntervalForResource = 140
    let session = URLSession(configuration: config, delegate: NoRedirect(), delegateQueue: nil)
    session.dataTask(with: req) { data, res, err in
      defer { session.finishTasksAndInvalidate() }
      guard err == nil, (res as? HTTPURLResponse)?.statusCode == 200, let data = data else {
        done(nil)
        return
      }
      done(decode(data))
    }.resume()
  }

  static func cli(_ input: String) -> String? {
    let fm = FileManager.default
    let paths = [
      "/opt/homebrew/bin/codex", "/usr/local/bin/codex",
      "/Applications/ChatGPT.app/Contents/Resources/codex-cli/CodexCLI.app/Contents/MacOS/codex",
      "/Applications/Codex.app/Contents/Resources/codex",
      fm.homeDirectoryForCurrentUser.appendingPathComponent(".local/bin/codex").path,
    ]
    guard let bin = paths.first(where: { fm.isExecutableFile(atPath: $0) }) else { return nil }
    return runCLI(bin, input)
  }

  static func runCLI(_ bin: String, _ input: String) -> String? {
    let fm = FileManager.default
    let root = fm.temporaryDirectory.appendingPathComponent("Footpath-" + UUID().uuidString)
    do {
      try fm.createDirectory(
        at: root, withIntermediateDirectories: false, attributes: [.posixPermissions: 0o700])
      defer { try? fm.removeItem(at: root) }
      let out = root.appendingPathComponent("note.txt")
      let status = root.appendingPathComponent("status")
      try Data().write(to: status)
      var env = ProcessInfo.processInfo.environment.filter {
        ["HOME", "USER", "TMPDIR", "LANG", "LOGNAME", "CODEX_HOME"].contains($0.key)
      }
      env["PATH"] = "/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin"
      func run(_ arguments: [String], _ text: String?, _ limit: Double) throws -> Bool {
        let p = Process()
        let pipe = Pipe()
        let done = DispatchSemaphore(value: 0)
        p.executableURL = URL(fileURLWithPath: bin)
        p.arguments = arguments
        p.currentDirectoryURL = root
        p.environment = env
        p.standardInput = pipe
        let log = try FileHandle(forWritingTo: status)
        defer { try? log.close() }
        p.standardOutput = text == nil ? log : FileHandle.nullDevice
        p.standardError = text == nil ? log : FileHandle.nullDevice
        p.terminationHandler = { _ in done.signal() }
        try p.run()
        if let text = text { try pipe.fileHandleForWriting.write(contentsOf: Data(text.utf8)) }
        try pipe.fileHandleForWriting.close()
        if done.wait(timeout: .now() + limit) != .success {
          if p.isRunning { p.terminate() }
          return false
        }
        return p.terminationStatus == 0
      }
      guard try run(["login", "status"], nil, 15),
        try String(contentsOf: status, encoding: .utf8).lowercased().contains(
          "logged in using chatgpt")
      else { return nil }
      var args = [
        "exec", "--ephemeral", "--skip-git-repo-check", "--ignore-user-config",
        "--sandbox", "read-only", "-c", "web_search=\"disabled\"", "-c", "project_doc_max_bytes=0",
        "-c", "model_reasoning_effort=\"low\"", "--color", "never", "-o", out.path,
      ]
      for feature in [
        "shell_tool", "unified_exec", "apps", "plugins", "memories", "multi_agent",
        "multi_agent_v2", "computer_use", "in_app_browser",
      ] {
        args += ["--disable", feature]
      }
      guard try run(args + ["-"], input, 150) else { return nil }
      return normalized(try String(contentsOf: out, encoding: .utf8))
    } catch { return nil }
  }
}
