function setupStudy() {
  const ankle = setupAnkle(),
    shoe = setupShoe(changed),
    tabs = Array.from(el("studyTabs").children);
  const pages = ["pathPage", "contactPage", "shoePage", "labPage"];
  let size = 1000,
    bins = [],
    tab = 0,
    items = [],
    current,
    cut = null,
    target = 1000 / 360,
    offset = 20,
    state = {},
    key = "",
    saved = {},
    pending = null;
  const fmt = (v, n = 1) => (Number.isFinite(v) ? v.toFixed(n) : "—");
  const signed = (x) => (x == null ? "—" : (x > 0 ? "+" : "") + fmt(x));
  function go(i) {
    if (tab !== i) {
      playing = false;
      ankle.stop();
    }
    tab = i;
    tabs.forEach((t, j) => {
      t.classList.toggle("active", i === j);
      t.setAttribute("aria-pressed", String(i === j));
      el(pages[j]).hidden = i !== j;
    });
    if (!R.length) return;
    if (i === 0) update();
    if (i === 1) display();
    if (i === 2) shoe.draw();
    if (i === 3) ankle.setLab();
  }
  tabs.forEach((t, i) => (t.onclick = () => go(i)));
  const snapshot = () => ({ size, tab, cut, target, offset, shoe: shoe.get() });
  function changed() {
    if (!key || demo || embedded) return;
    const entry = { ...snapshot(), tab: 0 };
    saved[key] = entry;
    send("study", { key, value: JSON.stringify(entry) });
  }
  function reset() {
    key = String(R[0].ts);
    state = pending || (!demo && saved[key]) || {};
    pending = null;
    items = Contact.prepare(R);
    size = [250, 500, 1000, 2000, 5000].includes(state.size) ? state.size : 1000;
    el("segmentSize").value = size;
    cut =
      Number.isFinite(state.cut) && state.cut > R[0].ts && state.cut <= R.at(-1).ts
        ? state.cut
        : null;
    offset = [0, 5, 10, 15, 20, 25, 30, 35, 40].includes(state.offset) ? state.offset : 20;
    el("cLag").value = offset;
    shoe.set(state.shoe || {});
    const choices = new Set(Contact.targets);
    for (const x of items) choices.add(Math.round(x.r.sp * 10) / 10);
    const list = [...choices]
      .sort((a, b) => a - b)
      .map((v) => [v, items.filter((x) => Math.abs(x.r.sp - v) <= 0.10000001).length])
      .filter(([v, n]) => n && v > 0);
    const best = list.slice().sort((a, b) => b[1] - a[1])[0];
    const six = 1000 / 360;
    target = list.some((x) => x[0] === state.target)
      ? state.target
      : list.some((x) => x[0] === six && x[1] >= 10)
        ? six
        : best?.[0] || six;
    el("cSpeed").replaceChildren(
      ...list.map(([v, n]) => {
        let t = Math.round(1000 / v);
        return new Option(
          Math.floor(t / 60) +
            "′" +
            String(t % 60).padStart(2, "0") +
            "″  ·  " +
            fmt(v, 2) +
            " m/s   ×" +
            n,
          String(v),
        );
      }),
    );
    el("cSpeed").value = target;
    ankle.stop();
    tab = [0, 1, 2, 3].includes(state.tab) ? state.tab : 0;
    setSplitOptions();
    recalc();
  }
  function setSplitOptions() {
    el("cSplit").replaceChildren(
      new Option("", ""),
      ...items
        .slice(1)
        .map(
          (x) =>
            new Option(
              (x.r.ref?.dist != null ? fmt(x.r.ref.dist / 1000, 2) + " km · " : "") +
                clock(stamp(x.r)) +
                " · #" +
                (x.index + 1),
              x.r.ts,
            ),
        ),
    );
    const options = el("cSplit");
    options.options[0].text = T("autoSplit");
    // Map each boundary to the first available running sample at or beyond it.
    let lastBoundary = 0,
      pos = 1;
    for (const { r } of items) {
      if (!Number.isFinite(r.ref?.dist)) continue;
      const boundary = Math.floor(r.ref.dist / size) * size;
      if (boundary > lastBoundary && r.ts > items[0].r.ts) {
        options.add(new Option(fmt(boundary / 1000, 2) + " km → " + clock(stamp(r)), r.ts), pos++);
      }
      lastBoundary = boundary;
    }
    options.value = cut ?? "";
    if (!options.value) cut = null;
  }
  function recalc() {
    current = Contact.at(items, target, offset, cut);
    delete summary.contact100;
    const info = Contact.preview(current, offset, cut !== null);
    if (info) summary.contact100 = info;
    say(
      "preview",
      summary.comparisons.length ? JSON.stringify(summary, null, 2) : T("insufficient"),
    );
  }
  function display() {
    let a = current,
      b = a.whole;
    say("whoShoe", shoe.caption());
    say("contactOrigin", demo ? T("synthetic") : T("local") + " · ±0.10 m/s");
    el("saveContact").disabled = !b || !!working;
    el("noRun").hidden = !!b;
    el("contactBody").hidden = !b;
    if (!b) return;
    el("cSplit").options[0].text = T("autoSplit");
    const parts = cut === null ? [T("earlier"), T("later")] : [T("fresh"), T("tired")];
    say("cGroup", T(cut === null ? "chronology" : "marked"));
    const kpis = [
      [T("cycles"), b.n],
      [T("span100"), fmt(b.excursion) + " mm"],
      [T("spread"), fmt(b.iqr) + (b.iqr === null ? "" : " mm")],
      ["GCT · CV", fmt(b.cv) + (b.cv === null ? "" : " %")],
    ];
    el("contactKpi").replaceChildren(
      ...kpis.map(([label, v]) => {
        const box = document.createElement("div"),
          h = document.createElement("small"),
          w = document.createElement("strong");
        h.textContent = label;
        w.textContent = v;
        box.append(h, w);
        return box;
      }),
    );
    const rows = [["", ...parts, "Δ"]];
    for (const [name, k, p] of [
      [T("cycles"), "n", 0],
      ["m/s", "v", 3],
      ["GCT · ms", "gct", 0],
      [T("span100") + " · mm", "excursion", 1],
      [T("spread") + " · mm", "iqr", 1],
      ["GCT CV · %", "cv", 1],
    ]) {
      const e = a.early?.[k],
        l = a.late?.[k];
      const ok = Number.isFinite(e) && Number.isFinite(l) && !a.reason && k !== "n";
      rows.push([name, fmt(e, p), fmt(l, p), ok ? (l > e ? "+" : "") + fmt(l - e, p) : "—"]);
    }
    const table = document.createElement("table");
    rows.forEach((r, i) => {
      let tr = table.insertRow();
      r.forEach((v) => {
        let cell = document.createElement(i ? "td" : "th");
        cell.textContent = v;
        tr.append(cell);
      });
    });
    el("cTable").replaceChildren(table);
    const when = (x) => clock(stamp(R[x.index]));
    say(
      "cWhen",
      [a.values.slice(0, a.h), a.values.slice(a.h)]
        .map((x) => (x.length ? when(x[0]) + " – " + when(x.at(-1)) : "—"))
        .join("   /   "),
    );
    const deltas = a.sensitivity.map((s) => s.delta);
    if (!a.reason) deltas.push(a.late.excursion - a.early.excursion);
    const sensitive = Math.min(...deltas) < 0 && Math.max(...deltas) > 0;
    const note = a.reason || (sensitive ? "unstableSign" : "observed");
    say(
      "verdict",
      (a.reason
        ? ""
        : T("span100") + " Δ " + signed(a.late.excursion - a.early.excursion) + " mm · ") + T(note),
    );
    el("verdict").classList.toggle("caution", !!a.reason || sensitive);
    say(
      "sensitivity",
      T("span100") +
        (a.reason ? "" : " Δ") +
        " · " +
        a.sensitivity
          .map((x) => x.offset + " ms → " + (a.reason ? fmt(x.range) : signed(x.delta)) + " mm")
          .join("   /   "),
    );
    say("lagValue", offset + " ms");
    say(
      "contactOrigin",
      el("contactOrigin").textContent +
        " · GCT " +
        b.count +
        "/" +
        b.n +
        " · ≈ " +
        fmt(1000 / Contact.quant(a.values.map((x) => x.rate)), 1) +
        " ms/" +
        T("points"),
    );
    el("cLegend").replaceChildren(
      ...parts.map((name, k) => {
        const v = document.createElement("b");
        v.textContent = "● " + name;
        v.style.color = k ? "#b25027" : "#096958";
        return v;
      }),
    );
    drawSegments();
    curve();
  }
  function drawSegments() {
    bins = Contact.segments(items, target, offset, size, match?.distance);
    el("segments").replaceChildren();
    el("saveSegments").hidden = el("segmentSize").hidden = !bins.length;
    say("segNote", T(bins.length ? "segNote" : "segMissing"));
    if (!bins.length) return;
    const table = document.createElement("table");
    const max = Math.max(1, ...bins.map((b) => b.all?.excursion || 0));
    function row(vals, percent) {
      const tr = table.insertRow();
      vals.forEach((v, i) => {
        const td = document.createElement(percent == null ? "th" : "td");
        td.textContent = v;
        if (i === 3 && percent > 0)
          td.style.background =
            "linear-gradient(to right,#cce8d9 " + percent + "%,transparent " + percent + "%)";
        tr.append(td);
      });
    }
    row([
      "km",
      T("cycles"),
      "min/km",
      T("span100") + " · mm",
      "GCT · ms",
      fmt(target, 2) + " ±0.10 · n",
      "m/s",
      T("span100") + " · mm",
      T("spread") + " · mm",
    ]);
    for (const { start, end, all, band } of bins) {
      const t = all ? Math.round(1000 / all.v) : 0;
      row(
        [
          fmt(start / 1000, 2) + " – " + fmt(end / 1000, 2),
          all?.n || 0,
          t ? Math.floor(t / 60) + "′" + String(t % 60).padStart(2, "0") + "″" : "—",
          fmt(all?.excursion),
          fmt(all?.gct, 0),
          band?.n || 0,
          fmt(band?.v, 3),
          band?.n >= 5 ? fmt(band.excursion) : "—",
          fmt(band?.iqr),
        ],
        (100 * (all?.excursion || 0)) / max,
      );
    }
    el("segments").append(table);
  }
  el("segmentSize").onchange = () => {
    size = +el("segmentSize").value;
    setSplitOptions();
    drawSegments();
    changed();
  };
  el("saveSegments").onclick = () => {
    const lines = [
      "start_m,end_m,assumed_lag_ms,n,median_speed_m_s,range_mm,gct_ms,target_m_s,tolerance_m_s,band_n,band_median_speed_m_s,band_range_mm,band_end_iqr_mm",
    ];
    for (const { start, end, all, band } of bins)
      lines.push(
        [
          start,
          end,
          offset,
          all?.n || 0,
          all?.v,
          all?.excursion,
          all?.gct,
          target,
          0.1,
          band?.n || 0,
          band?.v,
          band?.n >= 5 ? band.excursion : "",
          band?.iqr,
        ].join(","),
      );
    saveCSV("segments", lines.join("\r\n") + "\r\n");
  };
  function curve() {
    const a = current;
    if (!a?.whole) return;
    const z = +el("cCursor").value,
      cols = ["#097565", "#ca612c"];
    const lower = Math.min(0, ...a.values.map((x) => Math.min(...x.path))),
      upper = Math.max(0, ...a.values.map((x) => Math.max(...x.path)));
    const step = Math.max(1, Math.ceil((upper - lower) / 5)),
      lo = Math.floor(lower / step) * step,
      hi = Math.max(lo + step, Math.ceil(upper / step) * step);
    const x = (i) => 49 + i * 24.65,
      y = (v) => 217 - (188 * (v - lo)) / (hi - lo);
    const grid = (x1, y1, x2, y2, c) =>
      '<path d="M' + x1 + " " + y1 + "L" + x2 + " " + y2 + '" stroke="' + c + '"/>';
    const text = (x, y, v) =>
      '<text x="' +
      x +
      '" y="' +
      y +
      '" font-size="12" fill="#4f6b60" text-anchor="middle">' +
      v +
      "</text>";
    let g = text(20, 13, "mm");
    for (let v = lo; v <= hi; v += step)
      g += grid(49, y(v), 542, y(v), v ? "#dbe6dd" : "#8fafa3") + text(23, y(v) + 4, v);
    for (let i = 0; i <= 20; i += 5) g += text(x(i), 239, i * 5 + (i === 20 ? " ms" : ""));
    const line = (p, c, w, alpha) =>
      '<polyline fill="none" stroke-linecap="round" stroke-linejoin="round" opacity="' +
      alpha +
      '" stroke-width="' +
      w +
      '" stroke="' +
      c +
      '" points="' +
      p.map((v, i) => x(i) + "," + y(v)).join(" ") +
      '"/>';
    const skip = Math.ceil(a.values.length / 120);
    a.values.forEach((p, i) => {
      if (!(i % skip)) g += line(p.path, cols[+(i >= a.h)], 1.3, 0.16);
    });
    g += grid(x(z), 17, x(z), 218, "#193f35");
    const values = [a.early, a.late].map((s, i) => {
      if (!s) return "—";
      g +=
        line(s.path, cols[i], 3.3, 1) +
        '<circle cx="' +
        x(z) +
        '" cy="' +
        y(s.path[z]) +
        '" r="4.5" stroke="#fff" fill="' +
        cols[i] +
        '"/>';
      return signed(s.path[z]) + " mm";
    });
    el("cPlot").innerHTML = g;
    say("cPoint", z * 5 + " ms　" + values.join(" / "));
  }
  el("cCursor").oninput = curve;
  function modify() {
    offset = +el("cLag").value;
    target = +el("cSpeed").value;
    cut = +el("cSplit").value || null;
    if (reportNote) {
      reportNote = null;
      el("note").hidden = true;
      say("note", "");
      say("origin", "");
    }
    recalc();
    display();
    changed();
  }
  el("cSplit").onchange = el("cSpeed").onchange = modify;
  el("cLag").oninput = modify;
  el("resetLag").onclick = () => {
    el("cLag").value = 20;
    modify();
  };
  el("saveContact").onclick = () => {
    const lines = [
      "cycle,distance_m,group,manual_split,target_m_s,speed_m_s,assumed_lag_ms,gct_ms,range_mm," +
        Array.from({ length: 21 }, (_, i) => "y_mm_at_" + i * 5 + "ms").join(","),
    ];
    current.values.forEach((x, i) =>
      lines.push(
        [
          x.index + 1,
          x.distance ?? "",
          i < current.h ? "early" : "late",
          cut !== null ? 1 : 0,
          target.toFixed(4),
          x.v,
          offset,
          x.gct ?? "",
          x.excursion.toFixed(3),
          ...x.path.map((v) => v.toFixed(3)),
        ].join(","),
      ),
    );
    saveCSV("contact100", lines.join("\r\n") + "\r\n");
  };
  return {
    reset,
    go,
    snapshot,
    init: (m) => {
      for (const [id, s] of Object.entries(m || {}))
        try {
          saved[id] = JSON.parse(s);
        } catch {}
    },
    restore: (s) => {
      pending = s;
    },
    refresh: () => go(tab),
    resize: () => {
      if (tab === 2) shoe.draw();
    },
  };
}
