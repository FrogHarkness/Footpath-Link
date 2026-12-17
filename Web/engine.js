// The observed single-pod layout. Units and axes are estimates.
// Accept either a Uint8Array or a Buffer. Reject unknown or truncated archives.
const Motion = (() => {
  const sum = (xs) => xs.reduce((a, b) => a + b, 0);
  const mean = (xs) => sum(xs) / xs.length;
  function median(xs) {
    const a = xs.slice().sort((a, b) => a - b),
      n = a.length;
    return (a[Math.floor((n - 1) / 2)] + a[Math.floor(n / 2)]) / 2;
  }
  const round = (v, d = 2) => +v.toFixed(d);
  const span = (points) =>
    [0, 1, 2].map((k) => {
      const vals = points.map((p) => p[k]);
      return round((Math.max(...vals) - Math.min(...vals)) / 100);
    });
  function pages(bytes) {
    const end = bytes.length - 192;
    if (
      end < 512 ||
      end % 256 ||
      end > 64 * 1024 * 1024 ||
      [173, 222, 239, 190].some((b, i) => bytes[end + i] !== b) ||
      bytes.subarray(end, end + 96).some((b, i) => bytes[end + i + 96] !== b)
    )
      throw Error("badFile");
    const u = (i) => bytes[i ^ 2],
      word = (i) => u(i) * 256 + u(i + 1);
    const timestamp = (i) => word(i) * 65536 + word(i + 2),
      records = [];
    for (let p = 0; p + 512 <= end; p += 256) {
      const t = timestamp(p + 250),
        n = u(p + 247),
        hz = word(p + 248) / 100;
      if (
        u(p + 254) !== 32 ||
        u(p + 510) !== 34 ||
        n < 32 ||
        n > 77 ||
        u(p + 503) !== n ||
        t < 1500000000 ||
        t > 2400000000 ||
        timestamp(p + 506) !== t ||
        hz <= 20 ||
        hz >= 220
      )
        continue;
      let valid = true;
      for (let j = n * 3; j < 232; j++) if (u(p + j) !== 0) valid = false;
      const speed = word(p + 236),
        power = word(p + 238),
        scale = [240, 242, 244].map((x) => word(p + x));
      if (
        !valid ||
        !speed ||
        speed >= 13000 ||
        !power ||
        power >= 2400 ||
        scale.some((v) => !v || v >= 29000)
      )
        continue;
      const raw = Array.from({ length: n }, (_, j) =>
        [0, 1, 2].map((k) => (u(p + 3 * j + k) << 24) >> 24),
      );
      if (
        Math.abs((mean(raw.map((x) => x[0])) * scale[0]) / 127 - speed) > Math.max(70, speed * 0.07)
      )
        continue;
      const pos = [0, 0, 0];
      const path = raw.map((x) => x.map((v, k) => (pos[k] += (v * scale[k]) / 127000 / hz)));
      const pt = path.map((a, i) =>
        a.map((v, k) => Math.round((v - (pos[k] * (i + 1)) / n) * 10000)),
      );
      records.push({
        ts: t,
        n,
        hz,
        sp: speed / 1000,
        p: power,
        step: round((120 * hz) / n),
        pg: p / 256,
        d: pos.map((x) => round(x, 7)),
        pt,
        span: span(pt),
      });
      if (records.length > 24000) throw Error("large");
    }
    if (!records.length) throw Error("badFile");
    return records.sort((a, b) => a.ts - b.ts);
  }
  function groups(all) {
    const list = [];
    for (const r of all) {
      const last = list[list.length - 1];
      if (!last || r.ts - last[last.length - 1].ts > 300) list.push([r]);
      else last.push(r);
    }
    return list;
  }
  // RunLab and plain UTC,power_W CSV. Simple quoted cells are supported.
  function readCSV(text) {
    const rows = text
      .replace(/^\uFEFF/, "")
      .trim()
      .split(/\r?\n/);
    const cells = (line) => line.split(",").map((x) => x.trim().replace(/^"|"$/g, ""));
    const h = cells(rows.shift());
    const column = (...keys) => h.findIndex((x) => keys.includes(x));
    const time = column("UTC", "timestamp"),
      power = column("power_W", "功率_W");
    const keys = {
      cad: column("cadence_spm", "步频_spm"),
      gct: column("gct_ms", "触地_ms"),
      vo: column("vo_cm", "垂直振幅_cm"),
      speed: column("speed_m_s", "速度_m_s"),
      motion: column("motion", "状态_0静止1走2跑3未知"),
      dist: column("distance_m", "累计距离_m"),
    };
    if (time < 0 || power < 0 || rows.length > 200000) throw Error("badCsv");
    const map = new Map();
    for (const line of rows) {
      const c = cells(line);
      if (!c[time] || !/(?:Z|[+-]\d\d:\d\d)$/i.test(c[time]) || !c[power]) continue;
      const ts = Math.round(Date.parse(c[time]) / 1000),
        p = Number(c[power]);
      if (!Number.isFinite(ts) || !(p >= 0 && p < 3000)) continue;
      const r = { p };
      for (const [key, i] of Object.entries(keys)) {
        if (i >= 0 && c[i] && +c[i] >= 0 && +c[i] < 1000000) r[key] = +c[i];
      }
      map.set(ts, r);
    }
    if (map.size < 5) throw Error("badCsv");
    const times = Array.from(map.keys()).sort((a, b) => a - b);
    const first = times[0],
      last = times[times.length - 1];
    if (last - first > 172800) throw Error("badCsv");
    if (map.get(last).dist < 1000) throw Error("short");
    return { map, first, last };
  }
  function align(all, activity) {
    const { map, first, last } = activity;
    const subset = all.filter((r) => r.ts >= first - 300 && r.ts <= last + 300);
    const scores = [];
    for (let lag = -300; lag <= 300; lag++) {
      let n = 0,
        s = 0,
        t = 0,
        sq = 0,
        tq = 0,
        prod = 0,
        ae = 0;
      for (const r of subset) {
        const ref = map.get(r.ts + lag);
        if (!ref) continue;
        const a = r.p,
          b = ref.p;
        n++;
        s += a;
        t += b;
        sq += a * a;
        tq += b * b;
        prod += a * b;
        ae += Math.abs(a - b);
      }
      if (n < 5) continue;
      const corr =
        (prod * n - s * t) / Math.max(1e-9, Math.sqrt((sq * n - s * s) * (tq * n - t * t)));
      scores.push({ lag, n, corr, mae: ae / n, score: ae / n + 25 * (1 - corr) });
    }
    const floor = 0.75 * Math.max(0, ...scores.map((s) => s.n));
    const best = scores.filter((s) => s.n >= floor).sort((a, b) => a.score - b.score)[0];
    if (!best || best.corr < 0.8 || best.mae > 20) throw Error("badMatch");
    return {
      offset: best.lag,
      distance: map.get(last).dist,
      r: round(best.corr, 4),
      mae: round(best.mae, 3),
      first,
      last,
      records: subset
        .filter((r) => map.has(r.ts + best.lag))
        .map((r) => ({ ...r, ref: map.get(r.ts + best.lag) })),
    };
  }
  function summary(records) {
    const bins = new Map();
    for (const r of records) {
      if (
        r.step < 150 ||
        (r.ref?.cad ?? 150) < 150 ||
        (r.ref?.speed != null && Math.abs(r.sp - r.ref.speed) > 0.2)
      )
        continue;
      const i = Math.floor(r.sp * 4);
      if (!bins.has(i)) bins.set(i, []);
      bins.get(i).push(r);
    }
    function stats(rows) {
      const get = (fn) => round(median(rows.map(fn)));
      const result = {
        n: rows.length,
        speed_m_s: get((x) => x.sp),
        power_W: get((x) => x.p),
        estimated_spm: get((x) => x.step),
        estimated_ranges_cm: [0, 1, 2].map((k) => get((x) => x.span[k])),
      };
      for (const [f, label] of [
        ["cad", "cadence_spm"],
        ["gct", "ground_ms"],
        ["vo", "body_vertical_cm"],
      ]) {
        if (rows.every((x) => x.ref?.[f] > 0)) result[label] = get((x) => x.ref[f]);
      }
      return result;
    }
    const pairs = [];
    for (const [idx, rows] of bins) {
      if (rows.length < 10) continue;
      const h = Math.floor(rows.length / 2);
      const early = stats(rows.slice(0, h)),
        late = stats(rows.slice(h));
      if (Math.abs(early.speed_m_s - late.speed_m_s) <= 0.050001)
        pairs.push({ m_s: [idx / 4, (idx + 1) / 4], early, late });
    }
    return {
      cycle_count: records.length,
      comparisons: pairs.sort((a, b) => b.early.n + b.late.n - (a.early.n + a.late.n)).slice(0, 6),
    };
  }
  function xyz(r, relative = true) {
    return r.pt.map((p, i) =>
      p.map((v, j) => v / 10000 + (relative ? 0 : (r.d[j] * (i + 1)) / r.n)),
    );
  }
  return { pages, groups, readCSV, align, summary, xyz, median };
})();
if (typeof module !== "undefined") module.exports = Motion;
