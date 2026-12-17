// Orthographic, parametric illustration. Dimensions other than entered lengths and stack are illustrative.
function setupShoe(changed) {
  const canvas = el("shoeCanvas"),
    g = canvas.getContext("2d");
  let yaw = -0.48,
    pitch = 0.38,
    drag;
  const keys = ["type", "name", "size", "foot", "heel", "front", "len", "mount"];
  const input = (k) => el("shoe" + k[0].toUpperCase() + k.slice(1));
  const presets = new Map(SHOES.map((s) => [s.id, s]));
  const select = input("type");
  const custom = select.lastElementChild;
  for (const s of SHOES) {
    const label = [s.name, s.variant].filter(Boolean).join(" · ");
    select.add(new Option(label, s.id), custom);
  }
  function get() {
    const data = {};
    for (const k of keys) {
      const x = input(k);
      data[k] = ["type", "foot", "name"].includes(k)
        ? x.value.trim()
        : x.value && x.validity.valid
          ? +x.value
          : null;
    }
    return data;
  }
  function set(p) {
    const preset = presets.get(p.type);
    const a = {
      type: "unknown",
      name: preset?.name || "",
      size: null,
      foot: "?",
      heel: preset?.heel ?? null,
      front: preset?.front ?? null,
      len: null,
      mount: 54,
      ...p,
    };
    for (const k of keys) input(k).value = a[k] ?? "";
    el("shoeActive").hidden = !input("type").value || input("type").value === "unknown";
    draw();
  }
  function caption() {
    const p = get();
    if (p.type === "unknown") return T("shoeTab") + " · " + T("unset");
    return [
      p.name || T("manualShoe"),
      presets.get(p.type)?.variant,
      p.size ? "EU " + p.size : "",
      T(p.foot === "L" ? "left" : p.foot === "R" ? "right" : "unset"),
      (p.heel ?? "—") + " / " + (p.front ?? "—") + " mm",
    ]
      .filter(Boolean)
      .join(" · ");
  }
  for (const k of keys)
    input(k).oninput = () => {
      if (k === "type") {
        const { size, foot, type } = get();
        set({ size, foot, type });
      } else {
        if (["name", "heel", "front"].includes(k)) input("type").value = "custom";
        draw();
      }
      changed();
    };
  function draw() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const p = get(),
      L = p.len || 280,
      A = p.heel,
      F = p.front;
    const source = presets.get(p.type)?.source;
    say(
      "shoeSource",
      source
        ? T(source === "RunRepeat" ? "sampleSpec" : "brandSpec") + " · " + source
        : T("manualShoe"),
    );
    say("shoeCaption", caption());
    say("drop", T("dropLabel") + " " + (A && F ? +(A - F).toFixed(1) + " mm" : "—"));
    say("mountValue", p.mount + "%");
    const dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    g.scale(dpr, dpr);
    if (!A || !F) {
      g.fillStyle = "#fff";
      g.fillText(T("heel") + " + " + T("forefoot") + " · mm", 24, h / 2);
      return;
    }
    const { sin, cos, PI, exp, sqrt } = Math,
      side = p.foot === "L" ? 1 : p.foot === "R" ? -1 : 0;
    const size = Math.min(
      w / (L * 1.17),
      h / (L * (0.58 + 0.55 * Math.abs(sin(yaw) * sin(pitch))) + Math.max(0, A - 36)),
    );
    const project = ([x, y, z]) => {
      x -= L / 2;
      y -= 50;
      const depth = x * sin(yaw) + z * cos(yaw);
      return [
        w / 2 + size * (x * cos(yaw) - z * sin(yaw)),
        h / 2 + size * (-y * cos(pitch) + depth * sin(pitch)),
        depth * cos(pitch) + y * sin(pitch),
      ];
    };
    const faces = [];
    let bias = 0;
    function face(pts, color) {
      const b = pts.map(project);
      faces.push({ b, color, z: bias + b.reduce((s, v) => s + v[2], 0) / b.length });
    }
    const clamp = (x) => Math.min(1, Math.max(0, x)),
      smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
    const bell = (x, m, s) => exp(-(((x - m) / s) ** 2));
    const width = (t) =>
      L *
      (0.138 + 0.047 * bell(t, 0.72, 0.19) - 0.02 * bell(t, 0.4, 0.13)) *
      sqrt(Math.max(0, 1 - Math.pow(2 * t - 1, 6)));
    const center = (t) => side * L * (0.025 * bell(t, 0.4, 0.16) - 0.038 * bell(t, 1, 0.18));
    const rocker = (t) =>
      L * (0.085 * clamp((t - 0.71) / 0.29) ** 2 + 0.036 * clamp((0.17 - t) / 0.17) ** 2);
    const stack = (t) => A + (F - A) * smooth((t - 0.13) / 0.57);
    const upper = (t) =>
      L *
      (0.095 + 0.148 * bell(t, 0.26, 0.31) + 0.055 * bell(t, 0.052, 0.065)) *
      Math.sqrt(1 - (2 * t - 1) ** 12);
    function crown(t, z) {
      return [
        L * t,
        rocker(t) + stack(t) + upper(t) * sqrt(Math.max(0, 1 - z * z)),
        center(t) + width(t) * 0.91 * z,
      ];
    }
    const tone = (rgb, f) =>
      "rgb(" + rgb.map((c) => Math.min(255, Math.round(c * f))).join(",") + ")";
    function mesh(n, m, point, color) {
      for (let i = 0; i < n; i++)
        for (let j = 0; j < m; j++) {
          const a = i / n,
            b = (i + 1) / n,
            c = j / m,
            d = (j + 1) / m;
          face(
            [point(a, c), point(b, c), point(b, d), point(a, d)],
            color((a + b) / 2, (c + d) / 2),
          );
        }
    }
    const layers = [
      [0, 1, [34, 59, 57]],
      [0.12, 1.02, [226, 241, 220]],
      [0.56, 1.0, [42, 77, 71]],
      [0.625, 0.99, [188, 232, 107]],
      [1, 0.91],
    ];
    for (let i = 0; i < 4; i++) {
      const [a, b, rgb] = layers[i],
        [c, d] = layers[i + 1];
      for (const k of [-1, 1])
        mesh(
          54,
          3,
          (t, v) => [
            L * t,
            rocker(t) + stack(t) * (a + (c - a) * v),
            center(t) + k * width(t) * (b + (d - b) * v),
          ],
          (t, v) =>
            tone(
              i === 2 && !["m", "w"].includes(p.type) ? layers[1][2] : rgb,
              0.87 + 0.13 * v + 0.05 * cos(5 * t),
            ),
        );
    }
    mesh(
      54,
      8,
      (t, v) => [L * t, rocker(t), center(t) + width(t) * (v * 2 - 1)],
      () => "#305049",
    );
    mesh(
      60,
      24,
      (t, v) => crown(t, cos(v * PI)),
      (t, v) => {
        const f = 0.76 + 0.22 * sin(v * PI) + 0.08 * cos(6 * t);
        return tone(t < 0.14 || t > 0.94 ? [105, 190, 166] : [157, 222, 198], f);
      },
    );
    bias = 5;
    mesh(
      36,
      8,
      (u, v) => crown(0.193 + 0.135 * cos(2 * PI * u) * v, 0.7 * sin(2 * PI * u) * v),
      (u, v) => (v > 0.86 ? "#397c70" : "#112f32"),
    );
    for (let i = 0; i < 6; i++)
      for (const dir of [-1, 1]) {
        mesh(
          1,
          12,
          (u, v) => crown(0.355 + i * 0.048 + v * 0.052 + u * 0.012, (v - 0.5) * 0.92 * dir),
          () => "#f1f9de",
        );
      }
    for (const k of [-1, 1])
      for (let i = 0; i < 3; i++)
        mesh(
          2,
          9,
          (u, v) => crown(0.26 + 0.093 * i + 0.21 * v + 0.034 * u, k * (0.995 - 0.28 * v)),
          () => "#227265",
        );
    bias = 7;
    const m = p.mount / 100;
    mesh(
      26,
      12,
      (u, v) => {
        const t = m + 0.061 * cos(2 * PI * u) * sin(PI * v),
          z = 0.37 * sin(2 * PI * u) * sin(PI * v),
          pt = crown(t, z);
        pt[1] += 6 + 6 * cos(PI * v);
        return pt;
      },
      (u, v) => (v < 0.19 ? "#ffebce" : v < 0.56 ? "#ff8d45" : "#7b4229"),
    );
    faces.sort((a, b) => a.z - b.z);
    g.lineWidth = 0.8;
    g.lineJoin = "round";
    for (const { b, color } of faces) {
      g.fillStyle = g.strokeStyle = color;
      g.beginPath();
      for (const [x, y] of b) g.lineTo(x, y);
      g.closePath();
      g.fill();
      g.stroke();
    }
    if (pitch < 0.7 && Math.abs(yaw) < 0.85) {
      for (const t of [0.13, 0.7]) {
        const lo = project([L * t, rocker(t), center(t) + width(t)]),
          hi = project([L * t, rocker(t) + stack(t), center(t) + width(t)]);
        const x = lo[0];
        g.strokeStyle = "#142f2b";
        g.lineWidth = 1.6;
        g.beginPath();
        for (const y of [lo[1], hi[1]]) {
          g.moveTo(x - 5, y);
          g.lineTo(x + 5, y);
        }
        g.moveTo(x, hi[1]);
        g.lineTo(x, lo[1]);
        g.stroke();
        g.textAlign = "center";
        g.fillStyle = "#f1ffd8";
        g.font = "bold 14px system-ui";
        g.fillText(stack(t).toFixed(1) + " mm", x, lo[1] + 24);
      }
    }
  }
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    drag = [e.clientX, e.clientY, yaw, pitch];
  };
  canvas.onpointerup = canvas.onpointercancel = () => (drag = null);
  canvas.onpointermove = (e) => {
    if (drag) {
      yaw = drag[2] + 0.008 * (e.clientX - drag[0]);
      pitch = Math.min(1.57, Math.max(-0.8, drag[3] + 0.008 * (e.clientY - drag[1])));
      draw();
    }
  };
  for (const [id, x, y] of [
    ["shoe3d", -0.48, 0.38],
    ["shoeTop", 0, Math.PI / 2],
    ["shoeSide", 0, 0],
  ])
    el(id).onclick = () => {
      yaw = x;
      pitch = y;
      draw();
    };
  return { set, get, caption, draw };
}
