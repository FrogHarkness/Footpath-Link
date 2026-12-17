const assert = require("node:assert/strict");
const { registerCycle, importCycle, london } = require("../Web/compare");
const data = require("../Web/reference.json");
assert.deepEqual([...new Set(data.map((t) => t.id))], ["004", "006", "010"]);
assert.equal(new Set(data.map((t) => [t.id, t.speed].join("/"))).size, 9);
for (const item of data) {
  assert([2.5, 3.5, 4.5].includes(item.speed));
  assert(!item.name && item.count >= 20 && item.paths.length === 3);
  for (const path of item.paths) {
    assert.equal(path.length, item.end - item.start + 1);
    assert(path.every((p) => p.length === 3 && p.every(Number.isFinite)));
    assert(path[0].concat(path.at(-1)).every((x) => x === 0));
    const csv = "x_m,y_m,z_m\n" + path.map((p) => p.map((x) => x / 100).join(",")).join("\n");
    const read = importCycle(csv);
    const aligned = registerCycle(
      [
        [0, 0, 1],
        [10, 3, 5],
      ],
      read,
    );
    for (let j = 0; j < 3; j++) {
      const axis = aligned.map((p) => p[j]),
        raw = path.map((p) => p[j]);
      assert(
        Math.abs(Math.max(...axis) - Math.min(...axis) - Math.max(...raw) + Math.min(...raw)) <
          1e-6,
      );
      assert(
        Math.abs(
          j === 2 ? Math.min(...axis) - 1 : Math.max(...axis) + Math.min(...axis) - [10, 3][j],
        ) < 1e-6,
      );
    }
  }
}
assert.throws(() => importCycle("x_m,y_m,z_m\n" + "0,0,NaN\n".repeat(80)));
assert.throws(() => importCycle("x_m,y_m,z_m\n" + "1,1,1\n".repeat(80)));
assert.equal(london[3].length, 4);
assert.equal(london[4].length, 4);
console.log("Reference sets, physical scale, cycle import and race tables passed.");
