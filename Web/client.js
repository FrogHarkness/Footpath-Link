const el = (id) => document.getElementById(id);
const foot = el("foot"),
  time = el("chart"),
  views = Array.from(el("views").children);
const embedded = el("archive"),
  native = window.webkit?.messageHandlers?.link;
let all = [],
  groups = [],
  R = [],
  match = null,
  summary = null,
  reportNote = null,
  group = 0,
  demo = false;
let selected = 0,
  rel = true,
  batch = false,
  yaw = -0.48,
  pitch = 0.38,
  playing = false,
  frac = 0.56,
  started = 0,
  chosenView = 0;
let lang = "en",
  working = "",
  hasLatest = false,
  statusKey = "";
const T = (k) => I18N[lang][k] || I18N.en[k] || k;
const say = (id, t) => {
  el(id).textContent = t;
};
const date = (t) =>
  new Date(t * 1000).toLocaleDateString(lang, { year: "numeric", month: "short", day: "numeric" });
const clock = (t) =>
  new Date(t * 1000).toLocaleTimeString(lang, {
    hourCycle: "h23",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
const stamp = (r) => r.ts + (match?.offset || 0);
const settings = () => ({ lang, provider: el("provider").value, model: el("model").value.trim() });
function send(action, params = {}) {
  if (native && !embedded) native.postMessage({ action, ...settings(), ...params });
}
function status(key = "", bad = false, suffix = "") {
  statusKey = key;
  el("status").hidden = !key;
  el("status").classList.toggle("bad", bad);
  say("status", key ? T(key) + suffix : "");
}
function busy(mode = "") {
  working = mode;
  document
    .querySelectorAll(
      "#cSpeed,#cLag,#cSplit,#resetLag,#shoePage input,#shoeType,#shoeFoot,#segmentSize,#saveContact,#saveSegments",
    )
    .forEach((e) => (e.disabled = !!mode));
  if (!el("noRun").hidden) el("saveContact").disabled = true;
  document
    .querySelectorAll(".app input,.app button,.app select,select.app,#language")
    .forEach((e) => (e.disabled = !!mode));
  el("read").disabled = !!mode && mode !== "reading";
  say("read", T(mode === "reading" ? "stop" : "read"));
  el("ask").disabled = !!mode || !summary?.comparisons.length || demo;
}
function provider() {
  const api = el("provider").value === "api";
  el("modelBox").hidden = !api;
  say(
    "providerInfo",
    T(!summary?.comparisons.length ? "insufficient" : api ? "apiHelp" : "codexHelp"),
  );
}
function changeLanguage(l) {
  lang = Object.hasOwn(I18N, l) ? l : "en";
  document.documentElement.lang = lang;
  el("language").value = lang;
  document.querySelectorAll("[data-t]").forEach((e) => (e.textContent = T(e.dataset.t)));
  provider();
  busy(working);
  if (statusKey) status(statusKey, el("status").classList.contains("bad"));
  if (R.length) refresh();
}
function refresh() {
  el("welcome").hidden = true;
  el("workspace").hidden = false;
  el("latest").hidden = !hasLatest || demo;
  el("align").hidden = demo;
  el("block").hidden = groups.length <= 1 && !match;
  el("block").replaceChildren();
  groups.forEach((g, i) =>
    el("block").add(
      new Option(
        T("group") +
          " " +
          (i + 1) +
          " · " +
          date(g[0].ts) +
          " " +
          clock(g[0].ts) +
          " · " +
          g.length,
        i,
      ),
    ),
  );
  if (match) el("block").add(new Option(T("matched"), -1));
  el("block").value = String(group);
  say("source", T(demo ? "synthetic" : match ? "matched" : "local"));
  say(
    "date",
    date(stamp(R[0])) + "   " + clock(stamp(R[0])) + " – " + clock(stamp(R[R.length - 1])),
  );
  el("match").hidden = demo;
  say(
    "match",
    match
      ? "Δt " +
          (match.offset >= 0 ? "+" : "") +
          match.offset +
          " s   ·   r = " +
          match.r +
          "   ·   MAE " +
          match.mae +
          " W"
      : T(demo ? "synthetic" : "unmatched"),
  );
  el("counts").replaceChildren();
  for (const [name, n] of [
    ["cycles", R.length],
    ["points", R.reduce((s, r) => s + r.n, 0)],
  ]) {
    let d = document.createElement("div"),
      b = document.createElement("b"),
      v = document.createElement("small");
    b.textContent = n.toLocaleString(lang);
    v.textContent = T(name);
    d.append(b, v);
    el("counts").append(d);
  }
  el("notes").hidden = demo || (!!embedded && !reportNote);
  say("preview", summary.comparisons.length ? JSON.stringify(summary, null, 2) : T("insufficient"));
  provider();
  el("note").hidden = !reportNote;
  say("note", reportNote?.text || "");
  say("origin", reportNote ? reportNote.source + " · " + I18N[reportNote.lang].lang : "");
  busy(working);
  study.refresh();
}
function show(records, index, alignment = null, note = null, initial = null) {
  R = records;
  group = index;
  match = alignment;
  reportNote = note;
  summary = Motion.summary(R);
  study.reset();
  el("band").value = "0";
  const pool = R.filter((r) => r.step >= 150),
    c = pool.length ? pool : R;
  const mid = [0, 1, 2].map((i) => Motion.median(c.map((r) => r.span[i])));
  const loss = (r) => mid.reduce((s, m, i) => s + ((r.span[i] - m) / Math.max(m, 0.01)) ** 2, 0);
  selected = initial ?? R.indexOf(c.reduce((best, r) => (loss(r) < loss(best) ? r : best)));
  el("seq").max = R.length;
  playing = false;
  frac = 0.56;
  refresh();
}
function useFile(records, synthetic) {
  demo = synthetic;
  all = records;
  groups = Motion.groups(all);
  show(groups[groups.length - 1], groups.length - 1);
}
function fake() {
  const first = Date.UTC(2024, 0, 1, 12) / 1000;
  const samples = Array.from({ length: 28 }, (_, i) => {
    const pt = Array.from({ length: 72 }, (_, j) => {
      const a = (2 * Math.PI * (j + 1)) / 72;
      return [
        -3550 * Math.sin(a),
        -420 * (1 - Math.cos(a)),
        (695 + i * 4) * (1 - Math.cos(a)) * (1 + 0.43 * Math.sin(a)),
      ].map(Math.round);
    });
    return {
      n: 72,
      hz: 104,
      ts: first + i * 7,
      sp: 2.7,
      p: Math.round(190 + 25 * Math.sin(i / 3)),
      step: 173.33,
      pt,
      span: [71, 8.4, 15],
      d: [1.87, 0, 0],
      pg: i * 2,
    };
  });
  status();
  useFile(samples, true);
}
function handle(key, v) {
  switch (key) {
    case "refCSV":
      comparison.load(v);
      break;
    case "init": {
      study.init(v.studies);
      const l = navigator.language;
      hasLatest = !!v.latest;
      el("pod").value = v.pod || "";
      el("provider").value = v.provider === "api" ? "api" : "codex";
      el("model").value = v.model || "gpt-5-mini";
      changeLanguage(
        v.lang ||
          (/^zh/i.test(l) ? (/TW|HK|Hant|MO/.test(l) ? "zh-Hant" : "zh-Hans") : l.split("-")[0]),
      );
      break;
    }
    case "reading":
      busy("reading");
      status(v.msg, false, v.bytes ? " " + v.bytes.toLocaleString(lang) + " B" : "");
      break;
    case "stopped":
      busy();
      status(v, v !== "saved" && v !== "stop");
      break;
    case "data": {
      const raw = Uint8Array.from(atob(v), (x) => x.charCodeAt(0));
      const records = Motion.pages(raw);
      status();
      useFile(records, false);
      break;
    }
    case "csv": {
      const result = Motion.align(all, Motion.readCSV(v));
      const { records, ...alignment } = result;
      status();
      show(records, -1, alignment);
      break;
    }
    case "reply":
      reportNote = { text: v, source: el("provider").selectedOptions[0].text, lang };
      busy();
      status();
      refresh();
      el("note").scrollIntoView({ block: "center" });
      break;
    case "cancel":
      busy();
      status();
      break;
    case "status":
      status(v);
      break;
    case "error":
      busy();
      status(v, true);
      el("status").scrollIntoView({ block: "center" });
      break;
  }
}
window.receive = (key, v) => {
  try {
    handle(key, v);
  } catch (e) {
    busy();
    status(Object.hasOwn(I18N.en, e.message) ? e.message : "badFile", true);
  }
};
function update() {
  const r = R[selected];
  el("seq").value = selected + 1;
  el("prev").disabled = !selected;
  el("next").disabled = selected === R.length - 1;
  say("which", T("cycle") + " " + (selected + 1) + " / " + R.length);
  say("at", clock(stamp(r)));
  say("hz", r.n + " " + T("points") + " · " + (r.n / r.hz).toFixed(2) + " s · ≈ " + r.hz + " Hz");
  const xyz = coords(r);
  const values = ["front", "lat", "up"].map((k, i) => {
    const a = xyz.map((p) => p[i]);
    return [T(k), (Math.max(...a) - Math.min(...a)).toFixed(1) + " cm"];
  });
  values.push(
    [T("power"), r.p + " W"],
    [T("speed"), r.sp.toFixed(2) + " m/s"],
    [T("cad"), Math.round(r.step) + " spm"],
  );
  el("stats").replaceChildren();
  for (const [k, v] of values) {
    let row = document.createElement("div"),
      b = document.createElement("b");
    row.className = "row split";
    row.append(k);
    b.textContent = v;
    row.append(b);
    el("stats").append(row);
  }
  say("frame", T(rel ? "relative" : "travel") + " ⇄");
  say("play", (playing ? "Ⅱ " : "▶ ") + T(playing ? "pause" : "play"));
  say("extent", clock(stamp(R[0])) + " – " + clock(stamp(R[R.length - 1])));
  comparison.refresh();
  render();
  plot();
}
function plot() {
  const { g, w, h } = ctx(time);
  const first = R[0].ts,
    range = R[R.length - 1].ts - first || 1;
  const max = Math.max(
    100,
    Math.ceil(Math.max(...R.map((p) => Math.max(p.p, p.ref?.p || 0))) / 100) * 100,
  );
  const x = (r) => 47 + ((w - 64) * (r.ts - first)) / range,
    y = (p) => h - 22 - ((h - 36) * p) / max;
  g.font = "11px -apple-system,sans-serif";
  g.fillStyle = "#526c66";
  g.textAlign = "right";
  for (const p of [0, max / 2, max]) {
    line(g, [47, y(p)], [w - 17, y(p)], "#dce5df");
    g.fillText(p + (p === max ? " W" : ""), 41, y(p) + 4);
  }
  for (const r of R) {
    if (r.ref) ball(g, [x(r), y(r.ref.p)], 4, "#90aeab");
    ball(g, [x(r), y(r.p)], 2.5, "#137968");
  }
  const r = R[selected];
  line(g, [x(r), 7], [x(r), h - 18], "#ee883b");
  ball(g, [x(r), y(r.p)], 6, "white");
  ball(g, [x(r), y(r.p)], 4.2, "#e98841");
  for (let i = 0; i <= 4; i++) {
    g.textAlign = i === 0 ? "left" : i === 4 ? "right" : "center";
    g.fillText(clock(stamp(R[0]) + (i * range) / 4), 47 + ((w - 64) * i) / 4, h - 4);
  }
}
function csv(file) {
  let lines = [];
  if (file === "cycles") {
    lines = [
      "cycle,page,pod_UTC,offset_s,points,hz_est,speed_m_s,power_W,spm_est,range_x_cm,range_y_cm,range_z_cm,ref_power_W,ref_spm,ref_gct_ms,ref_vo_cm",
    ];
    R.forEach((r, i) =>
      lines.push(
        [
          i + 1,
          r.pg,
          new Date(r.ts * 1000).toISOString(),
          match?.offset,
          r.n,
          r.hz,
          r.sp,
          r.p,
          r.step,
          ...r.span,
          r.ref?.p,
          r.ref?.cad,
          r.ref?.gct,
          r.ref?.vo,
        ].join(","),
      ),
    );
  } else if (file === "samples") {
    lines = ["cycle,sample,t_s,x_m,y_m,z_m,forward_x_m,forward_y_m,forward_z_m"];
    R.forEach((r, i) => {
      const forward = Motion.xyz(r, false);
      Motion.xyz(r, true).forEach((point, j) =>
        lines.push(
          [
            i + 1,
            j + 1,
            ((j + 1) / r.hz).toFixed(6),
            ...point,
            ...forward[j].map((v) => v.toFixed(6)),
          ].join(","),
        ),
      );
    });
  } else {
    lines = [
      "x_m,y_m,z_m",
      ...Motion.xyz(R[selected], rel).map((a) => a.map((v) => v.toFixed(6)).join(",")),
    ];
  }
  const body = lines.join("\r\n") + "\r\n";
  saveCSV(file, body);
}
function saveCSV(file, body) {
  if (native && !embedded) send("export", { file, body });
  else {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([body], { type: "text/csv" }));
    a.download = file + ".csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2500);
  }
}
function coords(r, local = rel) {
  return [
    [0, 0, 0],
    ...r.pt.map((p, i) => p.map((v, j) => v / 100 + (local ? 0 : (r.d[j] * 100 * (i + 1)) / r.n))),
  ];
}
function ctx(canvas) {
  let w = canvas.clientWidth,
    h = canvas.clientHeight,
    s = Math.min(devicePixelRatio || 1, 3);
  if (canvas.width !== Math.round(w * s) || canvas.height !== Math.round(h * s)) {
    canvas.width = Math.round(w * s);
    canvas.height = Math.round(h * s);
  }
  let g = canvas.getContext("2d");
  g.setTransform(s, 0, 0, s, 0, 0);
  g.clearRect(0, 0, w, h);
  g.lineCap = "round";
  g.lineJoin = "round";
  return { g, w, h };
}
function line(g, a, b, c, l = 1) {
  g.strokeStyle = c;
  g.lineWidth = l;
  g.beginPath();
  g.moveTo(...a);
  g.lineTo(...b);
  g.stroke();
}
function ball(g, p, r, c) {
  g.beginPath();
  g.arc(...p, r, 0, Math.PI * 2);
  g.fillStyle = c;
  g.fill();
}
function grad(t) {
  let [a, b] =
    t < 0.55
      ? [
          [109, 226, 220],
          [215, 252, 122],
        ]
      : [
          [215, 252, 122],
          [255, 171, 99],
        ];
  let u = t < 0.55 ? t / 0.55 : (t - 0.55) / 0.45;
  return "rgb(" + a.map((c, i) => Math.round(c + (b[i] - c) * u)).join(",") + ")";
}
function render() {
  const { g, w, h } = ctx(foot),
    r = R[selected],
    sel = coords(r),
    ghost = batch
      ? R.slice(Math.max(0, selected - 4), selected + 5)
          .filter((x) => x !== r)
          .map((x) => coords(x))
      : [],
    overlay = comparison.trace,
    all = sel.concat(...ghost, overlay);
  let co = Math.cos(yaw),
    si = Math.sin(yaw),
    cp = Math.cos(pitch),
    sp = Math.sin(pitch);
  function rp([x, y, z]) {
    return [co * x - si * y, -cp * z - sp * (si * x + co * y)];
  }
  function bounds(a, j) {
    const v = a.map((p) => p[j]);
    return [Math.min(...v), Math.max(...v)];
  }
  let [xl, xh] = bounds(all, 0),
    [yl, yh] = bounds(all, 1),
    [zl, zh] = bounds(all, 2);
  let step = rel ? 10 : 20,
    floor = zl - 1,
    ceil = Math.max(zh, 10);
  let unit = chosenView == 3 ? 5 : step;
  const x0 = Math.floor(xl / unit) * unit,
    x1 = Math.ceil(xh / unit) * unit,
    y0 = Math.floor(yl / unit) * unit - unit * 0.3,
    y1 = Math.ceil(yh / unit) * unit + unit * 0.3;
  let cloud = all.concat([
    [x0, y0, floor],
    [x0, y1, floor],
    [x1, y0, floor],
    [x1, y1, floor],
  ]);
  let rr = cloud.map(rp),
    [x, X] = bounds(rr, 0),
    [y, Y] = bounds(rr, 1),
    s = Math.min((w - (w < 470 ? 35 : 83)) / Math.max(X - x, 1), (h - 68) / Math.max(Y - y, 1));
  let pos = (p) => {
    let [a, b] = rp(p);
    return [w / 2 + (a - (X + x) / 2) * s, h / 2 - 3 + (b - (Y + y) / 2) * s];
  };
  g.font = "11px -apple-system,sans-serif";
  if (Math.abs(sp) > 0.04) {
    for (let u = x0; u <= x1; u += unit)
      line(g, pos([u, y0, floor]), pos([u, y1, floor]), "#a9dbc025");
    for (let u = y0; u <= y1 + 0.001; u += unit)
      line(g, pos([x0, u, floor]), pos([x1, u, floor]), "#a9dbc025");
    line(g, pos([x0, 0, floor]), pos([x1, 0, floor]), "#c8f4cc44");
  } else {
    let side = chosenView == 3,
      lo = side ? y0 : x0,
      hi = side ? y1 : x1,
      curve = (x, z) => pos(side ? [0, x, z] : [x, 0, z]);
    for (let a = lo; a <= hi; a += unit) line(g, curve(a, zl - 1), curve(a, ceil), "#bde5ce22");
    for (let a = Math.floor(zl / 5) * 5; a <= ceil; a += 5)
      line(g, curve(lo, a), curve(hi, a), "#bde5ce33");
  }
  function trace(ar, c, l) {
    g.beginPath();
    ar.forEach((v, k) => {
      const b = pos(v);
      if (!k) g.moveTo(...b);
      else g.lineTo(...b);
    });
    g.lineWidth = l;
    g.strokeStyle = c;
    g.stroke();
  }
  if (Math.abs(cp) > 0.1 && Math.abs(sp) > 0.04)
    trace(
      sel.map(([a, b, c]) => [a, b, floor]),
      "#011e1b66",
      4,
    );
  ghost.forEach((p) => trace(p, "#d5fff350", 1.3));
  if (overlay.length) {
    g.save();
    g.setLineDash([6, 5]);
    trace(overlay, "#ff9cb8", 2.8);
    g.restore();
  }
  trace(sel, "#082b2766", 8);
  let points = sel.map(pos);
  for (let i = 1; i < points.length; i++)
    line(g, points[i - 1], points[i], grad((i - 0.5) / r.n), w < 500 ? 3.5 : 4.5);
  for (let i = 0; i < points.length; i += 5) ball(g, points[i], 1.25, "#153a32a0");
  let f = frac * r.n,
    k = Math.min(r.n - 1, Math.floor(f)),
    a = points[k],
    p = a.map((v, j) => v + (points[k + 1][j] - v) * (f - k));
  ball(g, points[0], 5.8, "#0c382e");
  ball(g, points[0], 3.5, "#81f4e3");
  if (!rel) {
    ball(g, points[r.n], 5.8, "#10362f");
    ball(g, points[r.n], 3.5, "#ffab63");
  }
  ball(g, p, 12, "#ffffff28");
  ball(g, p, 6, "#fff");
  ball(g, p, 3, "#225348");
  let d = unit;
  while (d * s > 75) d /= 2;
  let width = d * s;
  line(g, [22, h - 17], [22 + width, h - 17], "#c3dfd4");
  for (let i of [22, 22 + width]) line(g, [i, h - 20], [i, h - 14], "#c3dfd4");
  g.fillStyle = "#c3dfd4";
  g.textAlign = "left";
  g.fillText(d + " cm", 23, h - 26);
  g.textAlign = "right";
  g.fillText(
    T("cycle") +
      " " +
      Math.round(100 * frac) +
      "%   ·   " +
      ((frac * r.n) / r.hz).toFixed(2) +
      " s",
    w - 22,
    h - 14,
  );
  g.textAlign = "left";
  g.fillText(["3D", T("side"), T("top"), T("rear")][chosenView], 22, 23);
}
function tick(t) {
  if (!playing) return;
  frac = ((t - started) / 2600) % 1;
  render();
  requestAnimationFrame(tick);
}
el("play").onclick = () => {
  playing = !playing;
  el("play").textContent = (playing ? "Ⅱ " : "▶ ") + T(playing ? "pause" : "play");
  if (playing) {
    started = performance.now() - frac * 2600;
    requestAnimationFrame(tick);
  }
};
el("batch").onclick = () => {
  batch = !batch;
  el("batch").classList.toggle("sel", batch);
  render();
};
el("frame").onclick = () => {
  rel = !rel;
  update();
};
function select(i) {
  selected = Math.max(0, Math.min(R.length - 1, i));
  update();
}
el("seq").oninput = (e) => select(+e.target.value - 1);
el("prev").onclick = () => select(selected - 1);
el("next").onclick = () => select(selected + 1);
function view(j) {
  chosenView = j;
  views.forEach((b, i) => b.classList.toggle("sel", j === i));
}
views.forEach(
  (b, i) =>
    (b.onclick = () => {
      view(i);
      [yaw, pitch] = [
        [-0.48, 0.38],
        [0, 0],
        [0, Math.PI / 2],
        [-Math.PI / 2, 0],
      ][i];
      render();
    }),
);
let drag = null;
foot.onpointerdown = (e) => {
  foot.setPointerCapture(e.pointerId);
  drag = [e.clientX, e.clientY, yaw, pitch];
};
foot.onpointermove = (e) => {
  if (drag) {
    view(0);
    yaw = drag[2] + (e.clientX - drag[0]) * 0.011;
    pitch = Math.max(-1.55, Math.min(1.55, drag[3] + (e.clientY - drag[1]) * 0.012));
    render();
  }
};
foot.onpointerup = foot.onpointercancel = () => (drag = null);
foot.onkeydown = (e) => {
  if (e.key === "ArrowLeft") select(selected - 1);
  if (e.key === "ArrowRight") select(selected + 1);
};
time.onpointerdown = (e) => {
  const ts =
    R[0].ts + ((e.offsetX - 47) / (time.clientWidth - 64)) * (R[R.length - 1].ts - R[0].ts);
  select(R.reduce((p, r, i) => (Math.abs(r.ts - ts) < Math.abs(R[p].ts - ts) ? i : p), 0));
};
for (const [l, strings] of Object.entries(I18N)) el("language").add(new Option(strings.lang, l));
el("language").onchange = (e) => {
  changeLanguage(e.target.value);
  send("settings");
};
el("provider").onchange = () => {
  provider();
  send("settings");
};
el("model").onchange = () => send("settings");
el("demo").onclick = fake;
el("block").onchange = (e) => {
  let i = +e.target.value;
  if (i >= 0) show(groups[i], i);
};
el("read").onclick = () => {
  if (working === "reading") send("stop");
  else if (/^\d{1,5}$/.test(el("pod").value) && +el("pod").value > 0 && +el("pod").value <= 65535)
    send("read", { id: el("pod").value });
  else status("badId", true);
};
el("open").onclick = () => send("open");
el("folder").onclick = () => send("folder");
el("align").onclick = () => send("csv");
el("latest").onclick = () => send("latest");
el("ask").onclick = () => {
  if (!summary?.comparisons.length || working || demo) return;
  busy("coach");
  status("working");
  send("coach", { summary });
};
el("report").onclick = () =>
  send("report", {
    payload: JSON.stringify({
      records: R,
      match,
      note: reportNote,
      study: study.snapshot(),
      demo,
      lang,
      selected,
      benchmark: el("person").value === "other" ? "" : el("person").value,
      speedOption: el("targetV").value,
      pointOption: el("probePoint").value,
      lap: el("laps").value,
    }),
  });
el("one").onclick = () => csv("cycle");
for (const id of ["data", "samples"]) el(id).onclick = () => csv(id);
for (let i = -5; i <= 5; i++) {
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", "M-162,9 C-182,-16 -115,-98 -38,-49 S93,66 157,10 S-126,61 -162,9 Z");
  path.setAttribute("transform", "translate(0 " + i * 4 + ") rotate(" + i * 2 + ")");
  path.setAttribute("stroke-width", i === 0 ? "4.5" : "1.5");
  path.setAttribute("opacity", i === 0 ? "1" : ".28");
  el("bands").append(path);
}
window.addEventListener("resize", () => {
  if (R.length) {
    if (!el("pathPage").hidden) update();
    else study.resize();
  }
});
const comparison = setupComparison();
const study = setupStudy();
if (embedded) {
  document.body.classList.add("report");
  const snapshot = JSON.parse(
    new TextDecoder().decode(
      Uint8Array.from(atob(embedded.content.textContent), (c) => c.charCodeAt(0)),
    ),
  );
  changeLanguage(snapshot.lang);
  demo = snapshot.demo;
  if (snapshot.benchmark && LAB.some((b) => b.id === snapshot.benchmark))
    el("person").value = snapshot.benchmark;
  for (const [id, k] of [
    ["targetV", "speedOption"],
    ["probePoint", "pointOption"],
    ["laps", "lap"],
  ]) {
    if ([...el(id).options].some((x) => x.value === snapshot[k])) el(id).value = snapshot[k];
  }
  study.restore(snapshot.study);
  show(snapshot.records, 0, snapshot.match, snapshot.note, snapshot.selected);
} else handle("init", {});
