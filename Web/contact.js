// The device has no per-frame force sensor. Start the provisional contact
// window shortly after the anterior maximum. Keep the native time base.
const Contact = (() => {
  const quant = (xs, p = 0.5) => {
    if (!xs.length) return null;
    const a = xs.slice().sort((a, b) => a - b),
      z = p * (a.length - 1),
      k = Math.floor(z);
    return a[k] + (a[Math.min(k + 1, a.length - 1)] - a[k]) * (z - k);
  };
  const med = (rows, key) => quant(rows.map((x) => x[key]));
  const iqr = (xs) => quant(xs, 0.75) - quant(xs, 0.25);
  const span = (a) => Math.max(...a) - Math.min(...a);
  const targets = [2.5, 1000 / 360, 3, 3.25, 3.5, 3.75, 4, 4.5];
  function usable(r) {
    if (
      r.step < 150 ||
      (r.ref?.cad ?? 150) < 150 ||
      (r.ref?.speed != null && Math.abs(r.ref.speed - r.sp) > 0.2)
    )
      return false;
    if (r.ref?.motion != null && r.ref.motion !== 2) return false;
    if (
      r.ref?.gct != null &&
      (r.ref.gct < 100 || r.ref.gct > Math.min(60000 / (r.ref.cad || r.step), (500 * r.n) / r.hz))
    )
      return false;
    return r.n / r.hz > 0.15;
  }
  function prepare(records) {
    const seen = new Set(),
      items = [];
    for (let index = 0; index < records.length; index++) {
      const r = records[index];
      if (!usable(r) || seen.has(r.ts)) continue;
      seen.add(r.ts);
      let top = 0;
      for (let k = 1; k < r.pt.length; k++) if (r.pt[k][0] > r.pt[top][0]) top = k;
      items.push({ r, top, index });
    }
    return items.sort((a, b) => a.r.ts - b.r.ts);
  }
  function measure(item, offset) {
    const { r, top, index } = item;
    // Relative Y, in 0.1 mm units in the archive. Wrap at the cycle boundary.
    function y(ms) {
      const t = (ms * r.hz) / 1000,
        lo = Math.floor(t),
        a = (top + lo) % r.n;
      return (r.pt[a][1] + (r.pt[(a + 1) % r.n][1] - r.pt[a][1]) * (t - lo)) / 10;
    }
    const base = y(offset);
    const path = Array.from({ length: 21 }, (_, k) => y(offset + 5 * k) - base);
    const raw = [0, path[20]];
    for (let k = Math.ceil((offset * r.hz) / 1000); k <= ((offset + 100) * r.hz) / 1000; k++)
      raw.push(r.pt[(top + k) % r.n][1] / 10 - base);
    return {
      index,
      distance: r.ref?.dist,
      ts: r.ts,
      v: r.sp,
      gct: r.ref?.gct ?? null,
      cad: r.ref?.cad || r.step,
      path,
      excursion: span(raw),
      end: path[20],
      mid: path[10],
      rate: r.hz,
    };
  }
  function describe(a) {
    if (!a.length) return null;
    const g = a.map((x) => x.gct).filter(Number.isFinite);
    const m = g.reduce((v, x) => v + x, 0) / g.length;
    return {
      n: a.length,
      v: med(a, "v"),
      excursion: med(a, "excursion"),
      mid: med(a, "mid"),
      end: med(a, "end"),
      iqr: a.length >= 5 ? iqr(a.map((x) => x.end)) : null,
      gct: quant(g),
      count: g.length,
      cv:
        g.length >= 5
          ? (100 * Math.sqrt(g.reduce((s, x) => s + (x - m) ** 2, 0) / (g.length - 1))) / m
          : null,
      path: Array.from({ length: 21 }, (_, k) => quant(a.map((x) => x.path[k]))),
    };
  }
  function at(items, target, offset = 20, cut = null) {
    const selected = items.filter((x) => Math.abs(x.r.sp - target) <= 0.10000001);
    const values = selected.map((x) => measure(x, offset));
    const h =
      cut === null ? Math.floor(values.length / 2) : values.filter((x) => x.ts < cut).length;
    const early = describe(values.slice(0, h)),
      late = describe(values.slice(h));
    const reason = !(early?.n >= 5 && late?.n >= 5)
      ? "sparse"
      : Math.abs(early.v - late.v) > 0.050001
        ? "speedGap"
        : "";
    const sensitivity = [0, 20, 40].map((o) => {
      const list = selected.map((x) => measure(x, o));
      return {
        offset: o,
        range: med(list, "excursion"),
        delta: reason ? null : med(list.slice(h), "excursion") - med(list.slice(0, h), "excursion"),
      };
    });
    return { values, h, early, late, reason, sensitivity, whole: describe(values) };
  }
  const round = (x) => +x.toFixed(3);
  function preview(a, offset, marked) {
    if (a.reason) return null;
    const group = (s) => ({
      n: s.n,
      speed_m_s: round(s.v),
      range_mm: round(s.excursion),
      end_iqr_mm: round(s.iqr),
    });
    return {
      start_offset_ms: offset,
      manual_split: marked ? 1 : 0,
      earlier: group(a.early),
      later: group(a.late),
      delta_at_0_20_40_ms: a.sensitivity.map((x) => round(x.delta)),
    };
  }
  function segments(items, target, offset, size, total) {
    if (![250, 500, 1000, 2000, 5000].includes(size)) return [];
    const rows = items.filter(
      (x) => Number.isFinite(x.r.ref?.dist) && x.r.ref.dist >= 0 && x.r.ref.dist < 1e6,
    );
    if (!rows.length || rows.some((x, i) => i && x.r.ref.dist < rows[i - 1].r.ref.dist)) return [];
    const last = rows.at(-1).r.ref.dist;
    const end = total >= last && total < 1e6 ? total : last;
    const bins = Array.from({ length: Math.max(1, Math.ceil(end / size)) }, () => []);
    for (const x of rows)
      bins[Math.min(bins.length - 1, Math.floor(x.r.ref.dist / size))].push(measure(x, offset));
    return bins.map((b, i) => ({
      start: i * size,
      end: Math.min((i + 1) * size, end),
      all: describe(b),
      band: describe(b.filter((x) => Math.abs(x.v - target) <= 0.10000001)),
    }));
  }
  return { prepare, measure, at, targets, preview, quant, segments };
})();
if (typeof module !== "undefined") module.exports = Contact;
