const assert = require("node:assert/strict");
const Contact = require("../Web/contact.js");
const Motion = require("../Web/engine.js");
const { file, text } = require("./engine.cjs");
const aligned = Motion.align(Motion.pages(file), Motion.readCSV(text));
const rows = Contact.prepare(aligned.records);
assert.equal(rows.length, 28);
assert.equal(Contact.prepare([...aligned.records, ...aligned.records]).length, 28);
const baseline = Contact.at(rows, 2.75);
assert.equal(baseline.whole.iqr, 0);
assert.equal(baseline.h, 14);
assert.equal(baseline.whole.cv, 0);
assert.equal(Contact.at(rows, 2.75, 20, rows[8].r.ts).h, 8);
assert.equal(Contact.at(rows, 2.75, 20, rows[3].r.ts).reason, "sparse");
assert.equal(Contact.preview(Contact.at(rows, 4), 20, false), null);
const drift = rows.map((x, i) => ({ ...x, r: { ...x.r, sp: i >= 14 ? 2.83 : 2.67 } }));
assert.equal(Contact.at(drift, 2.75).reason, "speedGap");
const fake = (shift) => ({
  index: 0,
  top: 68,
  r: {
    n: 72,
    ts: 0,
    hz: 100,
    pt: Array.from({ length: 72 }, (_, i) => [0, shift + 10 * ((i + 4) % 72), 0]),
  },
});
const a = Contact.measure(fake(0), 15);
assert.deepEqual(a.path, Contact.measure(fake(1000), 15).path);
assert.equal(a.path[0], 0);
assert.equal(a.path[20], 10);
assert.equal(a.excursion, 10);
const splits = (size) => Contact.segments(rows, 2.75, 20, size, aligned.distance);
assert.equal(aligned.distance, 1350);
assert.deepEqual(
  splits(500).map((x) => x.all.n),
  [10, 10, 8],
);
assert.deepEqual(
  splits(1000).map((x) => x.band.n),
  [20, 8],
);
assert.equal(splits(250).at(-1).end, 1350);
assert.equal(splits(250).at(-1).band.iqr, null);
assert.equal(splits(5000).length, 1);
assert.equal(Contact.segments(rows.slice(0, 21), 2.75, 20, 1000, 1000)[0].all.n, 21);
assert.equal(Contact.segments([...rows].reverse(), 2.75, 20, 1000, 1350).length, 0);
assert.deepEqual(Contact.segments(Contact.prepare(Motion.pages(file)), 2.75, 20, 1000), []);
assert.equal(
  Contact.prepare(aligned.records.map((r) => ({ ...r, ref: { ...r.ref, motion: 1 } }))).length,
  0,
);
assert.equal(Contact.at(rows, 2.75, 20, rows[14].r.ts).whole.excursion, baseline.whole.excursion);
for (const b of require("../Web/ankle.json")) {
  assert.equal(b.ankle.length, b.to - b.ic + 1);
  assert.equal(b.force.length, b.ankle.length);
  assert.ok(b.ankle.length > 30);
}
console.log("Contact, stride windows, speed filters, distance bins and lab data passed");

const shoes = require("../Web/shoes.json");
assert.equal(new Set(shoes.map((s) => s.id)).size, shoes.length);
assert.equal(new Set(shoes.map((s) => s.name)).size, 14);
assert.equal(shoes.length, 19);
for (const s of shoes) {
  assert.ok(s.front > 0 && s.front <= s.heel && s.heel <= 80);
  assert.ok(s.source && s.url.startsWith("https://"));
}
const magic = shoes.find((s) => s.id === "m");
assert.deepEqual([magic.name, magic.heel, magic.front], ["ASICS MAGIC SPEED 3", 36, 29]);
console.log("Shoe preset IDs, geometry, sources and legacy profiles passed");
