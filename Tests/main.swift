import Foundation

// Local fixtures only. No pod, network connection or account is required.
let advert = Data([0xaa, 0xaa, 0x12, 0, 64, 0, 0, 0x34])
let pod = Identity(advert, targetID: 0x1234)!
precondition(pod.matched && pod.historical && !pod.running)
precondition(Identity(advert, targetID: 1)?.matched == false)
precondition(Identity(Data(), targetID: 1) == nil)

let part: [String: Any] = [
  "n": 6, "power_W": 201, "speed_m_s": 2.75, "estimated_spm": 171,
  "estimated_ranges_cm": [63, 6.5, 16], "raw_track": "private",
]
let pair: [String: Any] = ["m_s": [2.75, 3.0], "early": part, "late": part]
let example: [String: Any] = ["cycle_count": 12, "comparisons": [pair], "id": "private"]
let clean = Snapshot.sanitized(example)!
precondition(!clean.contains("private") && !clean.contains("raw_track"))
precondition(Snapshot.sanitized(["cycle_count": 12, "comparisons": []]) == nil)
precondition(Coach.prompt(clean, "ja").contains("Japanese"))

let request = try Coach.request(key: "example", model: "gpt-5-mini", input: clean)
precondition(request.url?.absoluteString == "https://api.openai.com/v1/responses")
precondition(request.value(forHTTPHeaderField: "Authorization") == "Bearer example")
let payload = try JSONSerialization.jsonObject(with: request.httpBody!) as! [String: Any]
precondition(payload["store"] as? Bool == false)
precondition(payload["input"] as? String == clean)
let success =
  #"{"status":"completed","output":[{"content":[{"type":"output_text","text":"Test note"}]}]}"#
precondition(Coach.decode(Data(success.utf8)) == "Test note")
precondition(Coach.decode(Data("{}".utf8)) == nil)

let fm = FileManager.default
let dir = fm.temporaryDirectory.appendingPathComponent(UUID().uuidString)
try fm.createDirectory(
  at: dir, withIntermediateDirectories: false, attributes: [.posixPermissions: 0o700])
defer { try? fm.removeItem(at: dir) }
let fixture = dir.appendingPathComponent("mock-cli")
let script = #"""
  #!/bin/sh
  set -eu
  if [ "$1" = login ]; then
    echo "Logged in using ChatGPT" >&2
    exit 0
  fi
  test "$1" = exec
  while [ "$1" != "-o" ]; do shift; done
  test "$(cat)" = "test input"
  echo "Mock response" > "$2"
  """#
try script.write(to: fixture, atomically: true, encoding: .utf8)
try fm.setAttributes([.posixPermissions: 0o700], ofItemAtPath: fixture.path)
precondition(Coach.runCLI(fixture.path, "test input") == "Mock response")
precondition(Coach.runCLI("/usr/bin/false", "test input") == nil)
print("Identity, privacy filter, API payload, API parsing and mock CLI passed.")
let contactGroup: [String: Any] = [
  "n": 6, "speed_m_s": 3.0, "range_mm": 22.2, "end_iqr_mm": 3.2, "shoe": "private",
]
var contact: [String: Any] = [
  "start_offset_ms": 20, "manual_split": 0, "earlier": contactGroup, "later": contactGroup,
  "delta_at_0_20_40_ms": [-1.0, 0.0, 1.0], "timestamp": "private",
]
var extended = example
extended["contact100"] = contact
let filtered = Snapshot.sanitized(extended)!
precondition(filtered.contains("contact100") && !filtered.contains("private"))
contact["delta_at_0_20_40_ms"] = [1.0]
extended["contact100"] = contact
precondition(Snapshot.sanitized(extended) == nil)
print("Contact summary validation passed.")
