import CoreBluetooth
import CryptoKit
import Foundation

struct Identity {
  var historical: Bool, running: Bool, matched: Bool
  init?(_ data: Data, targetID: Int) {
    let b = [UInt8](data)
    guard b.count >= 8 else { return nil }
    // Same two ANT number octets that appear in the app's scan result.
    for p in 0...(b.count - 8) where b[p] == 0xaa && b[p + 1] == 0xaa {
      historical = (b[p + 4] & 64) != 0
      running = (b[p + 4] & 128) != 0
      matched =
        (Int(b[p + 2]) << 8 | Int(b[p + 7]) == targetID
          || Int(b[p + 7]) << 8 | Int(b[p + 2]) == targetID)
      return
    }
    return nil
  }
}
let cService = CBUUID(string: "7E78AA18-72CD-D3B8-A81F-5B7E589BEA0F")
let dService = CBUUID(string: "3FE7AA12-44E3-CDB5-FC08-7DB6A30B0131")
let transferID = CBUUID(string: "3FE7AA13-44E3-CDB5-FC08-7DB6A30B0131")
let responseID = CBUUID(string: "7E78AA19-72CD-D3B8-A81F-5B7E589BEA0F")
let requestID = CBUUID(string: "7E78AA20-72CD-D3B8-A81F-5B7E589BEA0F")

// One reader per explicit request. Discard it on completion.
final class PodReader: NSObject, CBCentralManagerDelegate, CBPeripheralDelegate {
  let targetID: Int
  let status: (String, Int) -> Void
  let completion: (String, Data, Bool) -> Void
  var central: CBCentralManager?
  var pod: CBPeripheral?
  var inbound: CBCharacteristic?, reply: CBCharacteristic?, request: CBCharacteristic?
  var active = false, asked = false, subscriptions = false, matched = false, scanStarted = false
  var flagSeen = false
  var notified = Set<CBUUID>()
  var timer: Timer?, hardStop: Timer?, finalWait: Timer?
  var bytes = Data()
  var packets = 0
  var lastUpdate = Date.distantPast
  init(
    id: Int, status: @escaping (String, Int) -> Void,
    completion: @escaping (String, Data, Bool) -> Void
  ) {
    targetID = id
    self.status = status
    self.completion = completion
  }
  func put(_ key: String) { status(key, bytes.count) }
  func start() {
    active = true
    put("scan")
    central = CBCentralManager(
      delegate: self, queue: .main, options: [CBCentralManagerOptionShowPowerAlertKey: false])
    deadline(90, "bluetooth")
  }
  func deadline(_ seconds: Double, _ msg: String) {
    timer?.invalidate()
    timer = Timer.scheduledTimer(withTimeInterval: seconds, repeats: false) { [weak self] _ in
      self?.finish(msg)
    }
  }
  func centralManagerDidUpdateState(_ c: CBCentralManager) {
    guard active, c === central else { return }
    switch c.state {
    case .poweredOn:
      guard !scanStarted else { return }
      scanStarted = true
      put("scan")
      c.scanForPeripherals(
        withServices: nil, options: [CBCentralManagerScanOptionAllowDuplicatesKey: true])
      timer?.invalidate()
      timer = Timer.scheduledTimer(withTimeInterval: 55, repeats: false) { [weak self] _ in
        guard let s = self else { return }
        s.finish("missing")
      }
    case .poweredOff: finish("bluetooth")
    case .unauthorized: finish("bluetooth")
    case .unsupported: finish("bluetooth")
    default: break
    }
  }
  func centralManager(
    _ c: CBCentralManager, didDiscover p: CBPeripheral, advertisementData a: [String: Any],
    rssi: NSNumber
  ) {
    guard active, c === central, pod == nil, c.isScanning else { return }
    let label = a[CBAdvertisementDataLocalNameKey] as? String ?? p.name ?? ""
    let services = a[CBAdvertisementDataServiceUUIDsKey] as? [CBUUID] ?? []
    guard
      label.lowercased().hasPrefix("stryd") || services.contains(dService)
        || services.contains(cService)
    else { return }

    var fields = [Data]()
    if let m = a[CBAdvertisementDataManufacturerDataKey] as? Data { fields.append(m) }
    if let m = a[CBAdvertisementDataServiceDataKey] as? [CBUUID: Data] {
      for (u, v) in m { fields.append(u.data + v) }
    }
    for b in fields {
      guard let i = Identity(b, targetID: targetID) else { continue }
      guard i.matched else { continue }
      matched = true
      if i.running {
        finish("running")
        return
      }
      if !i.historical {
        if !flagSeen {
          flagSeen = true
          put("scan")
          deadline(10, "empty")
        }
        return
      }
      pod = p
      p.delegate = self
      c.stopScan()
      put("link")
      deadline(20, "failed")
      c.connect(p, options: nil)
      return
    }
  }
  func centralManager(_ c: CBCentralManager, didConnect p: CBPeripheral) {
    guard active, c === central, p === pod, matched else { return }
    put("link")
    deadline(20, "failed")
    p.discoverServices([cService, dService])
  }
  func centralManager(_ c: CBCentralManager, didFailToConnect p: CBPeripheral, error: Error?) {
    if p === pod && c === central { finish("failed") }
  }
  func centralManager(_ c: CBCentralManager, didDisconnectPeripheral p: CBPeripheral, error: Error?)
  {
    if p === pod && c === central { finish("failed") }
  }
  func peripheral(_ p: CBPeripheral, didDiscoverServices error: Error?) {
    guard active, p === pod else { return }
    guard error == nil, let keys = p.services,
      let ctrl = keys.first(where: { $0.uuid == cService }),
      let data = keys.first(where: { $0.uuid == dService })
    else {
      finish("failed")
      return
    }
    p.discoverCharacteristics([responseID, requestID], for: ctrl)
    p.discoverCharacteristics([transferID], for: data)
  }
  func peripheral(
    _ p: CBPeripheral, didDiscoverCharacteristicsFor service: CBService, error: Error?
  ) {
    guard active, p === pod, error == nil else {
      if p === pod { finish("failed") }
      return
    }
    for ch in service.characteristics ?? [] {
      if service.uuid == cService && ch.uuid == requestID && ch.properties.contains(.write) {
        request = ch
      }
      if service.uuid == cService && ch.uuid == responseID && ch.properties.contains(.notify) {
        reply = ch
      }
      if service.uuid == dService && ch.uuid == transferID && ch.properties.contains(.notify) {
        inbound = ch
      }
    }
    if !subscriptions, let r = reply, let d = inbound, request != nil {
      subscriptions = true
      p.setNotifyValue(true, for: r)
      p.setNotifyValue(true, for: d)
    }
  }
  func peripheral(
    _ p: CBPeripheral, didUpdateNotificationStateFor ch: CBCharacteristic, error: Error?
  ) {
    guard active, p === pod, ch === reply || ch === inbound else { return }
    guard error == nil && ch.isNotifying else {
      finish("failed")
      return
    }
    notified.insert(ch.uuid)
    if notified.count == 2, !asked, matched, let q = request {
      asked = true
      put("transfer")
      deadline(32, "failed")
      hardStop = Timer.scheduledTimer(withTimeInterval: 600, repeats: false) { [weak self] _ in
        self?.finish("failed")
      }
      // Sole control transaction: one history read. No erase, state change or replay.
      p.writeValue(Data([4, 3, 2]), for: q, type: .withResponse)
    }
  }
  func peripheral(_ p: CBPeripheral, didWriteValueFor ch: CBCharacteristic, error: Error?) {
    if active, p === pod, ch === request, error != nil { finish("failed") }
  }
  func peripheral(_ p: CBPeripheral, didUpdateValueFor ch: CBCharacteristic, error: Error?) {
    guard active, p === pod, asked else { return }
    guard error == nil, let value = ch.value else {
      finish("failed")
      return
    }
    if ch === inbound {
      guard !value.isEmpty else { return }
      guard bytes.count + value.count <= 64 * 1024 * 1024 else {
        finish("large")
        return
      }
      bytes.append(value)
      packets += 1
      if Date().timeIntervalSince(lastUpdate) > 0.5 {
        lastUpdate = Date()
        put("transfer")
        deadline(32, "failed")
      }
      if finalWait != nil { waitDone() }
    } else if ch === reply, let b = value.first {
      if b == 4 { waitDone() } else if b == 0 { finish("failed") } else { return }
    }
  }
  func waitDone() {
    finalWait?.invalidate()
    finalWait = Timer.scheduledTimer(withTimeInterval: 0.8, repeats: false) { [weak self] _ in
      guard let s = self else { return }
      s.finish(s.bytes.isEmpty ? "empty" : "saved", ok: !s.bytes.isEmpty)
    }
  }

  func finish(_ key: String, ok: Bool = false) {
    guard active else { return }
    active = false
    for t in [timer, finalWait, hardStop] { t?.invalidate() }
    if central?.isScanning == true { central?.stopScan() }
    if let p = pod {
      p.delegate = nil
      central?.cancelPeripheralConnection(p)
    }
    pod = nil
    reply = nil
    inbound = nil
    request = nil
    central?.delegate = nil
    completion(key, bytes, ok)
  }
}
