// World Athletics, London 2017 men's marathon, Tables 5 and 6.
// km/h, metres per step, Hz. These are discrete values, never XYZ.
const london = {
  3: [
    ["Geoffrey Kirui", 19.69, 1.71, 3.19],
    ["Tamirat Tola", 19.44, 1.77, 3.05],
    ["Alphonce Simbu", 18.03, 1.72, 2.91],
    ["Callum Hawkins", 18.04, 1.61, 3.12],
  ],
  4: [
    ["Geoffrey Kirui", 17.83, 1.6, 3.1],
    ["Tamirat Tola", 16.5, 1.53, 3.0],
    ["Alphonce Simbu", 17.66, 1.69, 2.89],
    ["Callum Hawkins", 18.64, 1.6, 3.23],
  ],
};
function importCycle(csv) {
  const rows = csv
    .replace(/^\uFEFF/, "")
    .trim()
    .split(/\r?\n/);
  if (rows.shift()?.trim() !== "x_m,y_m,z_m" || rows.length < 20 || rows.length > 2000)
    throw Error();
  const pts = rows.map((line) => {
    const parts = line.split(",");
    if (
      parts.length !== 3 ||
      parts.some((x) => !x.trim() || !Number.isFinite(+x) || Math.abs(+x) > 10)
    )
      throw Error();
    return parts.map((n) => 100 * Number(n));
  });
  if (Math.hypot(...pts[0].map((n, i) => n - pts.at(-1)[i])) > 15) throw Error();
  const span = [0, 1, 2].map((k) => {
    const a = pts.map((p) => p[k]);
    return Math.max(...a) - Math.min(...a);
  });
  if (span[0] < 5 || span[0] > 300 || span[1] > 100 || span[2] > 150 || span[2] < 1) throw Error();
  return pts;
}
// Translation only. Preserve physical scale. The pod's lateral sign is unverified.
function registerCycle(a, b) {
  function origin(curve) {
    return [0, 1, 2].map((k) => {
      const p = curve.map((x) => x[k]);
      return k === 2 ? Math.min(...p) : (Math.min(...p) + Math.max(...p)) / 2;
    });
  }
  const oa = origin(a),
    ob = origin(b);
  return b.map((p) => p.map((x, j) => x + oa[j] - ob[j]));
}
function setupComparison() {
  let custom = null,
    trace = [],
    target = null;
  const person = el("person"),
    speed = el("targetV"),
    point = el("probePoint"),
    band = el("band");
  function table(id, rows) {
    const t = document.createElement("table");
    for (const [i, values] of rows.entries()) {
      const tr = t.insertRow();
      for (const x of values) {
        const cell = document.createElement(i ? "td" : "th");
        cell.textContent = x;
        tr.append(cell);
      }
    }
    el(id).replaceChildren(t);
  }
  function race(r) {
    const step = r.ref?.cad || r.step;
    const rows = london[el("laps").value];
    table("race", [
      ["", "km/h", T("stepM"), "spm"],
      [
        T(demo ? "synthetic" : "own"),
        (3.6 * r.sp).toFixed(2),
        ((60 * r.sp) / step).toFixed(2),
        Math.round(step),
      ],
      ...rows.map(([n, v, l, h]) => [n, v.toFixed(2), l.toFixed(2), (60 * h).toFixed(1)]),
    ]);
  }
  function analysis() {
    const pairs = summary.comparisons;
    const k = pairs[+band.value] ? +band.value : 0;
    band.replaceChildren(...pairs.map((p, i) => new Option(p.m_s.join(" – ") + " m/s", i)));
    band.value = k;
    band.hidden = !pairs.length;
    el("analysis").hidden = demo;
    el("compareTable").hidden = !pairs.length;
    say("tryNext", T(pairs.length ? "drill" : "insufficient"));
    if (!pairs.length) return;
    const { early: a, late: b } = pairs[k];
    const fmt = (n) => (n == null ? "—" : String(n));
    const cols = [
      [T("cycles"), (x) => x.n],
      [T("speed") + " · m/s", (x) => x.speed_m_s],
      [T("power") + " · W", (x) => x.power_W],
      ["spm", (x) => x.cadence_spm ?? x.estimated_spm],
      ["GCT · ms", (x) => x.ground_ms],
      [T("bodyVO") + " · cm", (x) => x.body_vertical_cm],
      ...["front", "lat", "up"].map((key, i) => [
        "XYZ"[i] + " · " + T(key) + " · cm",
        (x) => x.estimated_ranges_cm[i],
      ]),
    ];
    table("compareTable", [
      [T("median"), T("earlier"), T("later"), "Δ"],
      ...cols
        .filter(([, f]) => f(a) != null && f(b) != null)
        .map(([key, f], i) => {
          const d = +(f(b) - f(a)).toFixed(2);
          return [key, fmt(f(a)), fmt(f(b)), i === 0 ? "—" : (d > 0 ? "+" : "") + d];
        }),
    ]);
  }
  function refresh() {
    const r = R[selected];
    race(r);
    analysis();
    const external = person.value === "other";
    const pool = LAB.filter(
      (b) => b.id === person.value && (!+speed.value || b.speed === +speed.value),
    );
    target = external
      ? custom
      : pool.sort((a, b) => Math.abs(r.sp - a.speed) - Math.abs(r.sp - b.speed))[0];
    speed.disabled = point.disabled = external || !target;
    el("overlayText").hidden = !target;
    el("refKey").hidden = !target || !rel;
    trace = [];
    say("refSource", "");
    el("traceMetrics").hidden = !target || !rel;
    if (!target) return;
    const delta = r.sp - target.speed;
    el("delta").className = Math.abs(delta) > 0.100001 ? "distant" : "closeV";
    const name = external ? custom.credit : "RBDS" + target.id;
    say(
      "delta",
      T(demo ? "synthetic" : "own") +
        " " +
        r.sp.toFixed(2) +
        "  /  " +
        name +
        " " +
        target.speed.toFixed(2) +
        " m/s  ·  Δ " +
        (delta > 0 ? "+" : "") +
        delta.toFixed(2) +
        " m/s",
    );
    say("inexact", !rel ? T("onlyRel") : Math.abs(delta) > 0.100001 ? T("mismatch") : T("near"));
    say(
      "rCaption",
      name +
        "  ·  " +
        target.speed.toFixed(2) +
        " m/s" +
        (external ? "" : "  ·  " + point.selectedOptions[0].text),
    );
    if (!rel) return;
    const mine = coords(r, true);
    trace = registerCycle(mine, target.paths[external ? 0 : +point.value]);
    const ranges = (curve) =>
      [0, 1, 2].map((i) => {
        const values = curve.map((p) => p[i]);
        return (Math.max(...values) - Math.min(...values)).toFixed(1);
      });
    const pace = (v) => {
      const t = Math.round(1000 / v);
      return Math.floor(t / 60) + "′" + ("0" + (t % 60)).slice(-2) + "″";
    };
    table("traceMetrics", [
      ["", "min/km", "spm", ...["front", "lat", "up"].map((k) => T(k) + " · cm")],
      [
        T(demo ? "synthetic" : "own"),
        pace(r.sp),
        Math.round(r.ref?.cad || r.step),
        ...ranges(mine),
      ],
      [name, pace(target.speed), external ? "—" : target.spm, ...ranges(trace)],
    ]);
    say(
      "refSource",
      external
        ? T("local")
        : "RBDS" +
            target.id +
            " · " +
            target.speed +
            " m/s · " +
            T("cycle") +
            " 1 / " +
            target.count +
            " · " +
            T("points") +
            " " +
            target.start +
            "–" +
            target.end +
            " · 150 Hz",
    );
  }
  function load(csv) {
    try {
      const credit = el("credit").value.trim(),
        v = +el("refSpeed").value;
      if (!credit || !(v >= 1 && v <= 12)) throw Error();
      const curve = importCycle(csv);
      custom = { credit, speed: v, paths: [curve] };
      person.querySelector('[value="other"]')?.remove();
      person.add(new Option(credit, "other"));
      person.value = "other";
      rel = true;
      say("customStatus", credit + " · " + curve.length);
      update();
    } catch {
      say("customStatus", T("refError"));
    }
  }
  el("loadRef").onclick = () => {
    if (
      !el("credit").value.trim() ||
      !(+el("refSpeed").value >= 1 && +el("refSpeed").value <= 12)
    ) {
      say("customStatus", T("refError"));
      return;
    }
    if (native && !embedded) send("reference");
    else el("refInput").click();
  };
  el("refInput").onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    e.target.value = "";
    try {
      load(file.size <= 262144 ? await file.text() : "");
    } catch {
      say("customStatus", T("refError"));
    }
  };
  for (const elem of [person, speed, point])
    elem.onchange = () => {
      if (person.value) rel = true;
      update();
    };
  band.onchange = analysis;
  el("laps").onchange = () => race(R[selected]);
  el("closest").onclick = () => {
    if (!target) return;
    const good = R.filter(
      (x) =>
        x.step >= 150 &&
        (x.ref?.cad ?? 150) >= 150 &&
        (x.ref?.speed == null || Math.abs(x.ref.speed - x.sp) <= 0.2),
    );
    if (!good.length) {
      say("inexact", T("insufficient"));
      return;
    }
    rel = true;
    const near = good.reduce((a, b) =>
      Math.abs(b.sp - target.speed) < Math.abs(a.sp - target.speed) ? b : a,
    );
    select(R.indexOf(near));
  };
  return {
    refresh,
    load,
    get trace() {
      return trace;
    },
  };
}
if (typeof module !== "undefined") module.exports = { registerCycle, importCycle, london };
