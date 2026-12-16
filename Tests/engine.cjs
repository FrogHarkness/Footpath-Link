const assert = require("node:assert/strict");
const motion = require("../Web/engine.js");

// Artificial cycles exercise the binary layout. No recorded data is shipped.
const count = 28,
  first = 1700000000;
const file = Buffer.alloc(count * 512 + 192);
file.set([173, 222, 239, 190], count * 512);
file.set([173, 222, 239, 190], count * 512 + 96);
const lines = ["UTC,power_W,cadence_spm,gct_ms,vo_cm,speed_m_s,distance_m"];
for (let i = 0; i < count; i++) {
  const p = Buffer.alloc(512);
  const power = 175 + ((17 * i) % 71);
  for (const k of [0, 256]) {
    p[k + 247] = 72;
    p[k + 254] = k ? 34 : 32;
    p.writeUInt32BE(first + i * 8, k + 250);
  }
  for (const [k, v] of [
    [236, 2750],
    [238, power],
    [240, 5500],
    [242, 1000],
    [244, 1650],
    [248, 10400],
  ])
    p.writeUInt16BE(v, k);
  for (let j = 0; j < 72; j++) {
    const angle = (2 * Math.PI * j) / 72;
    p[3 * j] = Math.round(63.5 * (1 - Math.cos(angle)));
    p[3 * j + 1] = Math.round(55 * Math.sin(angle));
    p[3 * j + 2] = Math.round(106 * (Math.sin(angle) * 0.78 + Math.sin(2 * angle) * 0.21));
  }
  for (let j = 0; j < 512; j++) file[512 * i + j] = p[j ^ 2];
  lines.push(
    [new Date((first + i * 8 + 17) * 1000).toISOString(), power, 174, 232, 7, 2.75, 50 * i].join(
      ",",
    ),
  );
}
const rows = motion.pages(file),
  text = lines.join("\r\n");
const checked = motion.align(rows, motion.readCSV(text));
assert.equal(rows.length, count);
assert.equal(checked.offset, 17);
assert.equal(checked.r, 1);
assert.deepEqual(motion.xyz(rows[0]).at(-1).map(Math.abs), [0, 0, 0]);
assert.equal(motion.groups([...rows, { ...rows[0], ts: first + 999 }]).length, 2);
assert.equal(motion.summary(checked.records).comparisons.length, 1);
assert.ok(!JSON.stringify(motion.summary(checked.records)).includes("ts"));
assert.throws(() => motion.readCSV("UTC,heart\n0,1"), /badCsv/);
assert.throws(() => motion.pages(file.subarray(1)), /badFile/);
assert.throws(() => motion.align(rows, { first: 0, last: 999, map: new Map() }), /badMatch/);
assert.throws(() => motion.readCSV(text.replace(/1350$/, "999")), /short/);
assert.doesNotThrow(() => motion.readCSV(text.replace(/1350$/, "1000")));
assert.equal(motion.summary(checked.records.slice(0, 9)).comparisons.length, 0);
assert.equal(motion.summary(checked.records.slice(0, 10)).comparisons.length, 1);
const shortened = Buffer.from(file);
shortened[shortened.length - 1] = 1;
assert.throws(() => motion.pages(shortened), /badFile/);
console.log("Synthetic motion and CSV alignment passed");
module.exports = { file, text };
