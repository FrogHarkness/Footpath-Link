# Footpath Link

This is an unofficial community integration and is **not affiliated with, endorsed by, or supported by Stryd**.

**Only for single pods. Stryd Duo has not been tested.**

[English](README.md) · [日本語](Docs/ja.md) · [한국어](Docs/ko.md) · [Español](Docs/es.md) · [Français](Docs/fr.md) · [繁體中文](Docs/zh-Hant.md) · [简体中文](Docs/zh-Hans.md)

[Download for macOS](https://github.com/FrogHarkness/Footpath-Link/releases/latest/download/Footpath-Link-macOS-universal.zip) · [Release notes and SHA-256](https://github.com/FrogHarkness/Footpath-Link/releases/latest) · [Build from source](#build-from-source)

Replay sampled foot motion after a run. Rotate a cycle in 3D, compare nearby cycles, or pick a point on the power chart. The app can read available history from your own pod over Bluetooth or open a saved `.footdata` file. No account is needed for local analysis.

![Footpath Link showing synthetic foot motion, one cycle and its position on the power chart](Docs/preview.png)

*The demo uses generated data.*

**Version 1.2** adds a 100 ms lateral motion chart, fatigue markers, distance splits, [19 adjustable presets across 14 running shoe models](Docs/shoes.md) and a separate ankle replay. See [methods and interpretation](Docs/contact.md).

The 3D comparison overlays nine anonymous elite treadmill cycles. Separate race tables show four named athletes. See [data sources, CSV import and comparison methods](Docs/comparison.md).

## First run

1. Use a Mac running macOS 13 or later, with Apple silicon or Intel. Unzip the download and move **Footpath Link.app** to Applications. The binary is ad hoc signed and has no Apple notarization. If macOS blocks it, you can review and [build the source](#build-from-source).
2. Choose your language in the upper right. Start with **Try sample data** to explore the viewer offline.
3. After your run, wake your own pod near your Mac and disconnect other Bluetooth clients. Enter the pod’s **ANT+ ID** and click **Read history**. The number identifies the pod. The transfer uses Bluetooth Low Energy. Allow Bluetooth access when prompted. Scanning starts only on request.
4. Alternatively, choose **Open .footdata**. **Archives** opens `~/Library/Application Support/Footpath Link/Archives/`. Completed transfers use `.footdata`. Interrupted transfers with received bytes use `.partial` and cannot be opened as complete files.
5. Choose a time block or match a CSV. Drag the trace, switch views, compare nearby cycles or pick a time on the chart. Export a cycle, all cycles or all samples as CSV. **Save report** creates a self-contained HTML viewer with the selected data, timestamps and any generated note. Treat exports as personal information.

The reader requests stored history and sends no erase or clock-setting command. It cannot recover samples that are no longer on the pod. An activity in a watch or phone calendar alone does not establish that the pod still has a recording. Firmware and format compatibility may vary. The reader stops if it detects an active run.

## Match a run by power

Use **Match CSV** with a UTF-8, comma-separated file containing one activity. The required columns are `UTC` (ISO 8601 with a time zone) and `power_W`. Optional columns are `cadence_spm`, `gct_ms`, `vo_cm`, `speed_m_s` and cumulative `distance_m`. Use decimal points and simple cells with no embedded commas. Supply the same power source at one-second resolution. If the final distance is available, the minimum is 1 km. A FIT file alone cannot supply this viewer’s 3D cycles.

When an existing RunLab export is available, **Latest RunLab run** reads `~/Library/Application Support/RunLab/最新跑步/逐点记录.csv` on demand. RunLab is optional.

Time gaps longer than five minutes start a new block. Matching searches clock offsets up to 300 seconds in either direction. It requires at least five overlaps, 75% of the best overlap count, a power correlation of at least 0.80 and a mean absolute difference of at most 20 W. Check the date, offset and power plot before interpreting a match.

## Optional feedback

Choose a provider under **Running form notes**, inspect **Preview statistics**, then click **Generate feedback** and confirm. Feedback is available after a run with enough comparable samples. The demo leaves it disabled.

- **Codex CLI** uses a local [Codex CLI](https://developers.openai.com/codex/noninteractive/) with an existing ChatGPT login. Check `codex login status`. The app runs a temporary read-only session and expects a recent CLI with `--ephemeral` and `--ignore-user-config`. It looks in the standard Homebrew paths, the ChatGPT and Codex app bundles, and `~/.local/bin`.
- **OpenAI API** uses the [Responses API](https://developers.openai.com/api/docs/quickstart) with your own key and a model available to your account. The default is [gpt-5-mini](https://developers.openai.com/api/docs/models/gpt-5-mini). The native secure field asks for a key for each request. The app does not save it. API requests set `store: false`. Check [API data controls](https://developers.openai.com/api/docs/guides/your-data/) for retention details.

Both modes use an online service and can incur usage charges or count against plan limits. Footpath Link supplies a fixed prompt in the selected language and numeric summaries. These exclude raw tracks, timestamps, filenames, GPS and pod identifiers. The app saves language, provider, model and pod number in local preferences. It never switches providers automatically.

## What the trace means

A cycle is an estimate of the motion of one pod. The relative view removes each cycle’s average motion. The other view adds the estimated displacement back. The axes and scale have no independent calibration. The app leaves gaps between sampled cycles, and cannot compare left and right feet. Use the display for personal comparison only.

For feedback, the app groups eligible cycles into 0.25 m/s speed bands. It compares earlier and later medians only when each half has at least five samples and their median speeds differ by at most 0.05 m/s. Up to six bands are sent. When eligible, the selected contact window adds two numeric group summaries and three timing checks. Shoe profiles and distance splits stay local. A note describes one run and can be wrong. It is not a medical assessment.

## Build from source

Use a current Xcode Command Line Tools installation with Swift, the macOS SDK and Python 3. The built app uses system frameworks. Node.js is only needed to run the JavaScript tests.

```sh
git clone https://github.com/FrogHarkness/Footpath-Link.git
cd Footpath-Link
./build.sh
open "build/Footpath Link.app"
```

To check a download, put the ZIP and [SHA256SUMS](https://github.com/FrogHarkness/Footpath-Link/releases/latest/download/SHA256SUMS) in the same folder and run `shasum -a 256 -c SHA256SUMS` there.

### Offline tests

```sh
mkdir -p build
node Tests/engine.cjs
node Tests/compare.cjs
node Tests/contact.cjs
xcrun swiftc Sources/PodReader.swift Sources/Coach.swift Tests/main.swift -o build/tests
./build/tests
```

Fixtures are synthetic. Tests cover decoding, power alignment, numeric filtering, API payloads and a mock CLI. They do not connect to a pod or submit requests to an AI service.
