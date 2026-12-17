function setupAnkle() {
  const $ = el,
    put = say;
  const cols = ["#13776c", "#be5531", "#6954b5"],
    mint = "#ccfb8c",
    sea = "#7be4d4",
    amber = "#df732b";
  const poly = (p, c, w = 2, op = 1) =>
    '<polyline fill="none" stroke="' +
    c +
    '" stroke-width="' +
    w +
    '" opacity="' +
    op +
    '" stroke-linejoin="round" stroke-linecap="round" points="' +
    p.map((q) => q.join(",")).join(" ") +
    '"/>';
  const dot = ([x, y], r, c) =>
    '<circle cx="' +
    x +
    '" cy="' +
    y +
    '" r="' +
    r +
    '" fill="' +
    c +
    '" stroke="#123c35" stroke-width="1.4"/>';
  const txt = (x, y, s, c = "#547368", anchor = "middle") =>
    '<text font-size="12" x="' +
    x +
    '" y="' +
    y +
    '" fill="' +
    c +
    '" text-anchor="' +
    anchor +
    '">' +
    s +
    "</text>";
  function chart(id, series, t, w = 410, h = 147) {
    const values = series.flatMap((x) => x.a),
      lo = Math.min(0, ...values),
      hi = Math.max(0, ...values),
      gap = hi - lo || 1;
    const left = 47,
      right = w - 12,
      X = (p) => left + p * (right - left),
      Y = (y) => h - 26 - ((y - lo) * (h - 43)) / gap;
    let g = "";
    for (let val of [lo, 0, hi].filter(
      (v, i, a) => a.indexOf(v) === i && (v === 0 || Math.abs(v) / gap > 0.14),
    )) {
      g +=
        poly(
          [
            [left, Y(val)],
            [right, Y(val)],
          ],
          val === 0 ? "#aec3b9" : "#dde6de",
          1,
        ) + txt(left - 7, Y(val) + 4, val.toFixed(gap > 100 ? 0 : 1), "#61776c", "end");
    }
    for (let i = 0; i < 5; i++) g += txt(X(i / 4), h - 5, 25 * i + "%");
    for (const z of series)
      g += poly(
        z.a.map((n, i) => [X(i / (z.a.length - 1)), Y(n)]),
        z.c,
        z.width || 2.3,
        z.op || 1,
      );
    g += poly(
      [
        [X(t), 6],
        [X(t), h - 24],
      ],
      "#163e35",
      1.1,
    );
    for (const z of series.filter((s) => !s.op))
      g += dot([X(t), Y(z.a[Math.round(t * (z.a.length - 1))])], 3.5, z.c);
    $(id).innerHTML = g;
  }
  let B,
    N,
    events,
    playing = false,
    last = 0,
    progress = 0,
    animation = 0;
  const signed = (x) => (x > 0 ? "+" : "") + x.toFixed(1);
  function draw() {
    const j = Math.min(N, Math.round((N * +$("labTime").value) / 1000)),
      t = j / N,
      A = B.ankle[j],
      K = B.knee[j],
      H = B.rear[j],
      ballPoint = B.ball[j];
    const X = (x) => 159 + 5.38 * x,
      Y = (y) => 324 - 5.38 * y,
      pos = (a) => [X(a[0]), Y(a[1])];
    let g = "";
    for (let i = 0; i <= 50; i += 10)
      g +=
        poly(
          [
            [26, Y(i)],
            [485, Y(i)],
          ],
          "#397061",
          0.8,
          0.72,
        ) + txt(20, Y(i) + 3, i, "#a6caba");
    g += txt(12, 15, "cm", "#b6d9cc", "start");
    g += poly(
      [
        [25, 324],
        [488, 324],
      ],
      sea,
      2,
    );
    for (let i = 31; i < 484; i += 15)
      g += poly(
        [
          [i, 326],
          [i - 7, 334],
        ],
        "#87b699",
        1,
      );
    // The shank follows the registered knee and ankle. The shoe is illustrative.
    const [ax, ay] = pos(A),
      [kx, ky] = pos(K),
      [hx, hy] = pos(H),
      [tx, ty] = pos(ballPoint);
    const ux = (tx - hx) / Math.hypot(tx - hx, ty - hy),
      uy = (ty - hy) / Math.hypot(tx - hx, ty - hy);
    const foot = (u, v) => [hx + (tx - hx) * u - uy * v, hy + (ty - hy) * u + ux * v];
    const norm = Math.hypot(kx - ax, ky - ay),
      nx = (ky - ay) / norm,
      ny = -(kx - ax) / norm;
    const shin = (u, v) => [ax + (kx - ax) * u + nx * v, ay + (ky - ay) * u + ny * v];
    const path = (d, fill, stroke, w) =>
      '<path d="' +
      d +
      '" fill="' +
      fill +
      '" stroke="' +
      stroke +
      '" stroke-width="' +
      w +
      '" stroke-linejoin="round"/>';
    const heel = foot(-0.13, 5),
      toe = [tx + 31 - 10 * uy, Math.min(314, ty + 10 + 13 * uy)];
    const allow = Math.min(1, Math.max(0, (t - 0.97) / 0.03)),
      base = 321 - allow * 3;
    const gap = hy - ty + 16;
    const rear = [hx - 12 - uy * 26, base - Math.max(0, -gap - 13)],
      front = [tx + 6, base - Math.max(0, gap - 12) * 0.68];
    const pad = [tx + 12, base - Math.max(0, gap - 12) * 0.45];
    const toeBase = [tx + 17 - uy * 4, Math.min(base, base - Math.max(0, gap - 10) * 0.3)];
    const solePath =
      "M" +
      rear +
      " C" +
      [rear[0] + 8, rear[1]] +
      " " +
      [front[0] - 25, front[1]] +
      " " +
      front +
      " Q" +
      pad +
      " " +
      toeBase +
      " Q" +
      [toe[0] + 4, toeBase[1]] +
      " " +
      toe;
    g += path(
      "M" +
        shin(0, -11) +
        " Q" +
        shin(0.25, -9) +
        " " +
        shin(0.55, -24) +
        " Q" +
        shin(0.84, -34) +
        " " +
        shin(1, -16) +
        " Q" +
        shin(1.14, 0) +
        " " +
        shin(1, 17) +
        " L" +
        shin(0, 11) +
        "Z",
      "#609e8f75",
      "#9dcaba",
      1.5,
    );
    g += poly([pos(K), pos(A)], "#c6e8d6", 2) + dot(pos(K), 5, sea);
    g += path(
      solePath +
        " Q" +
        [toe[0] + 4, ty - 7] +
        " " +
        foot(1.04, -8) +
        " Q" +
        foot(0.74, -7) +
        " " +
        foot(0.46, -17) +
        " Q" +
        [ax + 9, ay + 7] +
        " " +
        foot(0.11, -13) +
        " Q" +
        foot(-0.18, -19) +
        " " +
        heel +
        " Q" +
        foot(-0.17, 22) +
        " " +
        rear +
        "Z",
      "#357669",
      "#acd5c6",
      1.5,
    );
    g += path(solePath, "none", "#cee4d6", 5);
    for (let i = 0.51; i < 0.86; i += 0.08)
      g += poly([foot(i, -11), foot(i - 0.04, -3)], "#e0f3de", 2);
    g +=
      poly(B.ankle.map(pos), "#9ab87c", 1.6, 0.85) +
      poly(B.ankle.slice(0, j + 1).map(pos), mint, 3.5);
    g +=
      poly([pos(H), pos(ballPoint)], sea, 1.5) +
      dot(pos(H), 4, sea) +
      dot(pos(ballPoint), 4, sea) +
      dot(pos(A), 8, mint);
    g +=
      poly(
        [
          [ax, ay - 10],
          [ax - 16, ay - 38],
          [ax - 44, ay - 38],
        ],
        mint,
        1,
      ) + txt(ax - 48, ay - 34, T("ankle"), mint, "end");
    g += txt(255, 353, T("stance"), "#bddfca");
    $("labMotion").innerHTML = g;
    put(
      "labState",
      j === 0 ? T("ic") : j === N ? T("toeOff") : j < B.trans - B.ic ? T("brake") : T("push"),
    );
    put("labClock", Math.round(j / 0.3) + " ms");
    put("labFraction", Math.round(100 * t) + "%");
    const ds = B.ankle.map((p) => p.map((v, i) => v - B.ankle[0][i]));
    chart(
      "labAnkle",
      cols.map((c, i) => ({ c, a: ds.map((q) => q[i]) })),
      t,
    );
    function labels(names, values, colors) {
      return names
        .map(
          (name, i) =>
            '<span style="color:' + colors[i] + '">● ' + name + " " + values[i] + "</span>",
        )
        .join("　");
    }
    $("labLive").innerHTML = labels([T("axisX"), T("axisZ"), T("axisY")], ds[j].map(signed), cols);
    chart(
      "labForce",
      [1, 0].map((k, i) => ({ c: cols[i], a: B.force.map((q) => q[k]) })),
      t,
    );
    $("labRead").innerHTML = labels(
      [T("axisZ"), T("axisX")],
      [Math.round(B.force[j][1]), Math.round(B.force[j][0])],
      cols,
    );
    Array.from($("labEvents").children).forEach((e, i) =>
      e.classList.toggle("sel", events[i][1] === j),
    );
  }
  function stop() {
    cancelAnimationFrame(animation);
    playing = false;
    put("labPlay", "▶ 0.05× " + T("play"));
  }
  function run(now) {
    if (!playing) return;
    progress += ((now - last) * 0.05 * 300) / N;
    let val = progress;
    last = now;
    $("labTime").value = Math.min(1000, val);
    draw();
    if (val >= 1000) stop();
    else animation = requestAnimationFrame(run);
  }
  $("labPlay").onclick = () => {
    if (playing) {
      stop();
      return;
    }
    if (+$("labTime").value >= 1000) $("labTime").value = 0;
    playing = true;
    progress = +$("labTime").value;
    last = performance.now();
    put("labPlay", "Ⅱ " + T("pause"));
    animation = requestAnimationFrame(run);
  };
  $("labTime").oninput = () => {
    stop();
    draw();
  };
  function setLab() {
    stop();
    B = ANKLE.find((b) => b.id === $("labAth").value.slice(-3) && b.v === +$("labSpeed").value);
    N = B.to - B.ic;
    const z = B.ankle.map((x) => x[1]),
      low = z.indexOf(Math.min(...z));
    events = [
      ["100 ms", 30],
      [T("ic"), 0],
      [T("lowAnkle"), low],
      [T("peakVertical"), B.fmax],
      [T("push"), B.trans - B.ic],
      [T("toeOff"), N],
    ].sort((a, b) => a[1] - b[1]);
    $("labEvents").replaceChildren();
    for (const [title, j] of events) {
      let btn = document.createElement("button");
      btn.textContent =
        j === 30 && title === "100 ms" ? title : title + " " + Math.round(j / 0.3) + " ms";
      btn.onclick = () => {
        stop();
        $("labTime").value = Math.round((j / N) * 1000);
        draw();
      };
      $("labEvents").append(btn);
    }
    put("labLegend", "● " + T("ankle") + " · " + T("right") + " · " + T("stance"));
    put(
      "labInfo",
      T("ankle") +
        " · 0–100 ms · " +
        T("axisY") +
        " Δ " +
        signed(B.ankle[30][2] * 10) +
        " mm　/　" +
        T("lowAnkle") +
        " " +
        signed((z[low] - z[0]) * 10) +
        " mm　/　GCT " +
        Math.round(N / 0.3) +
        " ms",
    );
    draw();
  }
  $("labAth").onchange = $("labSpeed").onchange = setLab;
  return { setLab, stop };
}
