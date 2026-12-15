// Original canvas figures for this portfolio. Every figure draws with the
// --hairline-* tokens: `plate` fills mask what sits behind, `hi` is lit,
// `edge` is a silhouette, `mid` is structure, `lo` recedes.

export type Colors = {
  plate: string;
  hi: string;
  edge: string;
  mid: string;
  lo: string;
  stroke: number;
  mono: string;
};

export type Frame<S> = {
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
  /** seconds since mount (frozen under reduced motion) */
  t: number;
  dt: number;
  /** smoothed pointer in CSS px; follows the sketch's idle path when no pointer */
  px: number;
  py: number;
  hovering: boolean;
  /** 0→1, eases in while a real pointer is present */
  presence: number;
  intensity: number;
  reduced: boolean;
  c: Colors;
  s: S;
  data: unknown;
};

export type SketchDef<S> = {
  aspect: number;
  init: (data: unknown) => S;
  draw: (f: Frame<S>) => void;
  idle?: (t: number, w: number, h: number) => [number, number];
  onKey?: (key: string, s: S, data: unknown) => string | undefined;
};

const define = <S>(d: SketchDef<S>) => d as unknown as SketchDef<unknown>;

/* ------------------------------------------------------------------ utils */

const TAU = Math.PI * 2;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
type Pt = [number, number];

function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

type Spring = { x: number; v: number };
function spring(s: Spring, target: number, k: number, dt: number) {
  if (dt === 0) {
    s.x = target;
    s.v = 0;
    return;
  }
  const d = 2 * Math.sqrt(k);
  s.v += ((target - s.x) * k - s.v * d) * dt;
  s.x += s.v * dt;
}

const fontSize = (w: number) => clamp(w * 0.021, 8, 11);

function text(
  f: Frame<unknown>,
  str: string,
  x: number,
  y: number,
  color: string,
  size = fontSize(f.w),
  align: CanvasTextAlign = "left",
) {
  const { ctx } = f;
  ctx.font = `${size}px ${f.c.mono}`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function path(ctx: CanvasRenderingContext2D, pts: Pt[]) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
}

function box(f: Frame<unknown>, x: number, y: number, w: number, h: number, stroke: string) {
  const { ctx } = f;
  ctx.fillStyle = f.c.plate;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = stroke;
  ctx.strokeRect(x, y, w, h);
}

/** Small blueprint ticks just outside a rectangle's corners. */
function corners(f: Frame<unknown>, x: number, y: number, w: number, h: number, color: string, len = 4) {
  const { ctx } = f;
  const g = 3;
  ctx.strokeStyle = color;
  ctx.beginPath();
  for (const [cx, cy, sx, sy] of [
    [x - g, y - g, 1, 1],
    [x + w + g, y - g, -1, 1],
    [x - g, y + h + g, 1, -1],
    [x + w + g, y + h + g, -1, -1],
  ]) {
    ctx.moveTo(cx + sx * len, cy);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx, cy + sy * len);
  }
  ctx.stroke();
}

function polyLength(pts: Pt[]) {
  let L = 0;
  for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return L;
}

function along(pts: Pt[], frac: number): Pt {
  let target = clamp(frac, 0, 1) * polyLength(pts);
  for (let i = 1; i < pts.length; i++) {
    const seg = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (target <= seg || i === pts.length - 1) {
      const u = seg ? clamp(target / seg, 0, 1) : 0;
      return [lerp(pts[i - 1][0], pts[i][0], u), lerp(pts[i - 1][1], pts[i][1], u)];
    }
    target -= seg;
  }
  return pts[pts.length - 1];
}

const wander = (sx: number, sy: number, ax = 0.32, ay = 0.26, cx = 0.5, cy = 0.5) =>
  (t: number, w: number, h: number): Pt => [
    w * (cx + ax * Math.sin(t * sx)),
    h * (cy + ay * Math.sin(t * sy + 1.3)),
  ];

/* ================================================================ 00 CONTOUR
   A field of ridgelines. Each row is a plate that masks the rows behind it;
   the pointer pushes a ridge up through the field. */

const contour = define<Record<string, never>>({
  aspect: 5 / 4,
  init: () => ({}),
  idle: wander(0.29, 0.43, 0.3, 0.2, 0.5, 0.55),
  draw(f) {
    const { ctx, w, h, t, c } = f;
    const R = 30;
    const N = 72;
    const top = h * 0.2;
    const depth = h * 0.64;
    const rowHalf = (v: number) => w * (0.28 + 0.15 * v);

    const vp = (f.py - top) / depth;
    const up = (f.px - w / 2) / (2 * rowHalf(clamp(vp, 0, 1))) + 0.5;
    const sig = 0.06 + 0.1 * f.intensity;
    const amp = (0.08 + 0.17 * f.intensity) * h;
    const swell = 0.022 * h;
    let peak = 0;

    for (let r = 0; r < R; r++) {
      const v = r / (R - 1);
      const y0 = top + v * depth;
      const hw = rowHalf(v);
      const pts: Pt[] = [];
      const lit: number[] = [];
      for (let i = 0; i < N; i++) {
        const u = i / (N - 1);
        const wave = Math.sin(u * 7 + t * 0.7 + v * 5) * 0.6 + Math.sin(u * 15 - t * 0.45 + v * 9) * 0.4;
        const du = u - up;
        const dv = (v - vp) * 1.3;
        const g = Math.exp(-(du * du + dv * dv) / (2 * sig * sig));
        peak = Math.max(peak, g);
        const z = swell * wave * Math.sin(Math.PI * u) + amp * g * Math.sin(Math.PI * u);
        pts.push([w / 2 + (u - 0.5) * 2 * hw, y0 - z]);
        lit.push(g);
      }
      // plate: mask everything behind, down to this row's baseline
      path(ctx, pts);
      ctx.lineTo(pts[N - 1][0], y0 + 2);
      ctx.lineTo(pts[0][0], y0 + 2);
      ctx.closePath();
      ctx.fillStyle = c.plate;
      ctx.fill();

      path(ctx, pts);
      ctx.strokeStyle = r % 5 === 4 ? c.edge : c.mid;
      ctx.stroke();

      // lit stretch near the pointer
      ctx.beginPath();
      let open = false;
      for (let i = 0; i < N; i++) {
        if (lit[i] > 0.18) {
          if (!open) ctx.moveTo(pts[i][0], pts[i][1]);
          else ctx.lineTo(pts[i][0], pts[i][1]);
          open = true;
        } else open = false;
      }
      ctx.globalAlpha = 0.55 + 0.45 * f.presence;
      ctx.strokeStyle = c.hi;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // side rails + depth ticks
    const fs = fontSize(w);
    ctx.strokeStyle = c.lo;
    path(ctx, [[w / 2 - rowHalf(0), top], [w / 2 - rowHalf(1), top + depth]]);
    ctx.stroke();
    path(ctx, [[w / 2 + rowHalf(0), top], [w / 2 + rowHalf(1), top + depth]]);
    ctx.stroke();
    for (let k = 0; k <= 5; k++) {
      const v = k / 5;
      const x = w / 2 + rowHalf(v) + 6;
      const y = top + v * depth;
      path(ctx, [[x, y], [x + 4, y]]);
      ctx.stroke();
      text(f, String(k * 6).padStart(2, "0"), x + 8, y, c.edge, fs * 0.85);
    }

    text(f, "CONTOUR FIELD", 12, 14, c.edge, fs);
    text(f, `${R}×${N}`, w - 12, 14, c.edge, fs, "right");
    text(
      f,
      `u ${clamp(up, 0, 1).toFixed(2)}  v ${clamp(vp, 0, 1).toFixed(2)}  z ${(peak * (0.08 + 0.17 * f.intensity)).toFixed(2)}`,
      12,
      h - 14,
      f.presence > 0.5 ? c.hi : c.edge,
      fs,
    );
  },
});

/* ============================================================ 01 SCHEMATIC
   The stack as a signal-flow diagram: languages feed the UI, API and store
   layers, which ship to the cloud. Pulses travel the wires; pointing at a
   block lights it and everything it touches. */

const NODES = [
  { t: "LANG", s: "py · ts · java · c++", x: 0.17, y: 0.5 },
  { t: "UI", s: "react · next · vite", x: 0.5, y: 0.2 },
  { t: "API", s: "fastapi · express", x: 0.5, y: 0.5 },
  { t: "STORE", s: "redis · sql", x: 0.5, y: 0.8 },
  { t: "CLOUD", s: "vercel · render", x: 0.83, y: 0.5 },
];
const EDGES: [number, number][] = [
  [0, 1],
  [0, 2],
  [0, 3],
  [1, 2],
  [2, 3],
  [1, 4],
  [2, 4],
  [3, 4],
];

const schematic = define<{ hover: Spring[] }>({
  aspect: 5 / 4,
  init: () => ({ hover: NODES.map(() => ({ x: 0, v: 0 })) }),
  idle: wander(0.23, 0.37, 0.36, 0.32),
  draw(f) {
    const { ctx, w, h, t, c, s } = f;
    const fs = fontSize(w);
    const bw = w * 0.22;
    const bh = h * 0.13;
    const rect = (i: number) => {
      const n = NODES[i];
      return { x: n.x * w - bw / 2, y: n.y * h - bh / 2, cx: n.x * w, cy: n.y * h };
    };

    // blueprint dots
    ctx.fillStyle = c.lo;
    const step = Math.max(14, w / 28);
    for (let x = step / 2; x < w; x += step) for (let y = step / 2; y < h; y += step) ctx.fillRect(x, y, 1, 1);

    // hovered block
    const reach = 10 + 40 * f.intensity;
    let hov = -1;
    let best = Infinity;
    NODES.forEach((_, i) => {
      const r = rect(i);
      const dx = Math.max(r.x - f.px, 0, f.px - (r.x + bw));
      const dy = Math.max(r.y - f.py, 0, f.py - (r.y + bh));
      const d = Math.hypot(dx, dy);
      if (d < reach && d < best) {
        best = d;
        hov = i;
      }
    });
    s.hover.forEach((sp, i) => spring(sp, i === hov ? 1 : 0, 160, f.dt));

    // wires
    const wires = EDGES.map(([a, b]) => {
      const A = rect(a);
      const B = rect(b);
      let pts: Pt[];
      if (Math.abs(A.cx - B.cx) < 1) {
        pts = [[A.cx, A.y + bh], [B.cx, B.y]];
      } else {
        const x1 = A.x + bw;
        const x2 = B.x;
        const mx = (x1 + x2) / 2;
        pts = [[x1, A.cy], [mx, A.cy], [mx, B.cy], [x2, B.cy]];
      }
      const on = Math.max(s.hover[a].x, s.hover[b].x);
      return { pts, on };
    });

    wires.forEach(({ pts, on }) => {
      path(ctx, pts);
      ctx.strokeStyle = c.mid;
      ctx.stroke();
      if (on > 0.02) {
        ctx.globalAlpha = on;
        ctx.strokeStyle = c.hi;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    });

    // pulses
    const speed = 0.16 + 0.34 * f.intensity;
    wires.forEach(({ pts, on }, e) => {
      const L = polyLength(pts);
      for (let k = 0; k < 2; k++) {
        const ph = (t * speed * (1 + on) * (220 / Math.max(L, 40)) + k / 2 + e * 0.17) % 1;
        const head = along(pts, ph);
        const tail = along(pts, ph - 0.12);
        ctx.strokeStyle = on > 0.5 ? c.hi : c.edge;
        path(ctx, [tail, head]);
        ctx.stroke();
        ctx.fillStyle = on > 0.5 ? c.hi : c.edge;
        ctx.fillRect(head[0] - 1.5, head[1] - 1.5, 3, 3);
      }
    });

    // blocks
    NODES.forEach((n, i) => {
      const r = rect(i);
      const on = s.hover[i].x;
      const lift = on * 3;
      box(f, r.x, r.y - lift, bw, bh, on > 0.5 ? c.hi : c.edge);
      if (on > 0.05) corners(f, r.x, r.y - lift, bw, bh, c.edge);
      // ports
      ctx.fillStyle = c.plate;
      ctx.strokeStyle = c.mid;
      for (const [x, y] of [
        [r.x, r.cy - lift],
        [r.x + bw, r.cy - lift],
      ]) {
        ctx.fillRect(x - 2, y - 2, 4, 4);
        ctx.strokeRect(x - 2, y - 2, 4, 4);
      }
      text(f, n.t, r.x + 7, r.y - lift + bh * 0.33, on > 0.5 ? c.hi : c.edge, fs);
      const sub = fs * 0.82;
      f.ctx.font = `${sub}px ${c.mono}`;
      if (f.ctx.measureText(n.s).width < bw - 12) text(f, n.s, r.x + 7, r.y - lift + bh * 0.7, c.edge, sub);
      text(f, String(i).padStart(2, "0"), r.x + bw - 6, r.y - lift + bh * 0.33, c.mid, fs * 0.8, "right");
    });

    const links = hov < 0 ? 0 : EDGES.filter(([a, b]) => a === hov || b === hov).length;
    text(f, "SIGNAL FLOW", 12, 14, c.edge, fs);
    text(f, `${NODES.length} blocks · ${EDGES.length} wires`, w - 12, 14, c.edge, fs, "right");
    text(
      f,
      hov < 0 ? "node —" : `node ${NODES[hov].t.toLowerCase()} · ${links} links`,
      12,
      h - 14,
      hov < 0 ? c.edge : c.hi,
      fs,
    );
  },
});

/* =============================================================== 03 TRAY
   An index-card tray of experience and credentials. The card under the
   pointer (or chosen with ← →) lifts; its neighbours follow, less. */

export type TrayCard = { tab: string; title: string; sub: string };

type TrayState = { sel: number; kbd: boolean; anchor: number | null; lift: Spring[] };

const tray = define<TrayState>({
  aspect: 5 / 4,
  init: (data) => ({
    sel: 0,
    kbd: false,
    anchor: null,
    lift: (data as TrayCard[]).map(() => ({ x: 0, v: 0 })),
  }),
  onKey(key, s, data) {
    const cards = data as TrayCard[];
    const K = cards.length;
    let next = s.sel;
    if (key === "ArrowRight" || key === "ArrowDown") next = Math.min(K - 1, s.sel + 1);
    else if (key === "ArrowLeft" || key === "ArrowUp") next = Math.max(0, s.sel - 1);
    else if (key === "Home") next = 0;
    else if (key === "End") next = K - 1;
    else return undefined;
    s.sel = next;
    s.kbd = true;
    s.anchor = null;
    const cd = cards[next];
    return `${cd.title}, ${cd.sub}. Card ${next + 1} of ${K}.`;
  },
  draw(f) {
    const { ctx, w, h, t, c, s } = f;
    const cards = f.data as TrayCard[];
    const K = cards.length;
    const fs = fontSize(w);
    const cw = w * 0.52;
    const ch = h * 0.44;
    const x0 = w * 0.1;
    const dx = (w * 0.8 - cw) / Math.max(1, K - 1);
    const dy = h * 0.032;
    const base = h * 0.88;

    // who is selected
    if (s.kbd && f.hovering) {
      if (s.anchor === null) s.anchor = f.px;
      else if (Math.abs(f.px - s.anchor) > 6) s.kbd = false;
    }
    if (!s.kbd) {
      if (f.hovering) s.sel = clamp(Math.floor((f.px - x0) / dx), 0, K - 1);
      else if (!f.reduced) s.sel = Math.floor(t / 1.8) % K;
    }

    const sigma = 0.5 + 1.4 * f.intensity;
    s.lift.forEach((sp, i) => {
      const d = i - s.sel;
      const target = i === s.sel ? 1 : 0.32 * Math.exp(-(d * d) / (2 * sigma * sigma));
      spring(sp, target, 150, f.dt);
    });

    // back to front
    for (let i = 0; i < K; i++) {
      const cd = cards[i];
      const x = x0 + i * dx;
      const lift = s.lift[i].x * ch * 0.5;
      const y = base - (K - 1 - i) * dy - ch - lift;
      const on = i === s.sel;
      const col = on ? c.hi : s.lift[i].x > 0.15 ? c.edge : c.mid;

      const tw = cw * 0.3;
      const th = fs * 1.9;
      const tx = x + 6 + (i % 3) * (cw - tw - 12) * 0.5;
      box(f, tx, y - th, tw, th + 1, col);
      box(f, x, y, cw, ch, col);
      // hide the tab's bottom edge where it joins the card
      ctx.strokeStyle = c.plate;
      path(ctx, [[tx + 0.8, y], [tx + tw - 0.8, y]]);
      ctx.stroke();
      text(f, cd.tab, tx + tw / 2, y - th / 2, col, fs * 0.85, "center");

      text(f, cd.title, x + 10, y + fs * 1.7, on ? c.hi : c.edge, fs * 1.05);
      text(f, cd.sub, x + 10, y + fs * 3.3, c.edge, fs * 0.85);
      text(f, String(i + 1).padStart(2, "0"), x + cw - 10, y + fs * 1.7, c.mid, fs * 0.85, "right");
      // ruled lines
      ctx.strokeStyle = c.lo;
      for (let k = 0; k < 4; k++) {
        const ly = y + fs * 4.6 + k * fs * 1.3;
        if (ly < y + ch - 4) {
          path(ctx, [[x + 10, ly], [x + cw - 10, ly]]);
          ctx.stroke();
        }
      }
    }

    // tray front
    const fy = h * 0.72;
    box(f, w * 0.05, fy, w * 0.9, h * 0.2, c.edge);
    const hwid = w * 0.14;
    ctx.strokeStyle = c.mid;
    ctx.beginPath();
    ctx.roundRect(w / 2 - hwid / 2, fy + h * 0.05, hwid, h * 0.04, h * 0.02);
    ctx.stroke();
    text(f, `INDEX · ${String(K).padStart(2, "0")}`, w * 0.08, fy + h * 0.15, c.edge, fs * 0.9);
    text(f, `${String(s.sel + 1).padStart(2, "0")} / ${String(K).padStart(2, "0")}`, w * 0.92, fy + h * 0.15, c.hi, fs * 0.9, "right");
  },
});

/* ========================================================== P.01 BROADCAST
   A bid leaves one client, reaches the hub, and fans out to every other
   client at once. Point near a client to make it the bidder. */

const broadcast = define<{ cycle: number; origin: number; count: number; flash: number[] }>({
  aspect: 5 / 4,
  init: () => ({ cycle: -1, origin: 0, count: 41, flash: Array(8).fill(0) }),
  idle: wander(0.31, 0.47, 0.38, 0.34),
  draw(f) {
    const { ctx, w, h, t, c, s } = f;
    const fs = fontSize(w);
    const M = 8;
    const cx = w / 2;
    const cy = h * 0.52;
    const rx = w * 0.36;
    const ry = h * 0.3;
    const sz = Math.max(10, w * 0.055);
    const pos = Array.from({ length: M }, (_, i): Pt => {
      const a = (i / M) * TAU - TAU / 4;
      return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry];
    });

    let near = 0;
    let nd = Infinity;
    pos.forEach(([x, y], i) => {
      const d = Math.hypot(x - f.px, y - f.py);
      if (d < nd) {
        nd = d;
        near = i;
      }
    });

    const P = 2.4 - 1.1 * f.intensity;
    const cycle = Math.floor(t / P);
    const ph = f.reduced ? 0.25 : (t % P) / P;
    if (cycle !== s.cycle) {
      s.cycle = cycle;
      s.origin = near;
      s.count++;
    }

    // ring + links
    ctx.strokeStyle = c.lo;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([2, 3]);
    pos.forEach((p) => {
      path(ctx, [[cx, cy], p]);
      ctx.strokeStyle = c.mid;
      ctx.stroke();
    });
    ctx.setLineDash([]);

    // phase A: bid travels in; phase B: fan out
    const o = pos[s.origin];
    if (ph < 0.3) {
      const a = ph / 0.3;
      path(ctx, [o, [lerp(o[0], cx, a), lerp(o[1], cy, a)]]);
      ctx.strokeStyle = c.hi;
      ctx.stroke();
      const p: Pt = [lerp(o[0], cx, a), lerp(o[1], cy, a)];
      ctx.fillStyle = c.hi;
      ctx.fillRect(p[0] - 2, p[1] - 2, 4, 4);
    } else {
      const b = clamp((ph - 0.3) / 0.45, 0, 1);
      ctx.globalAlpha = 1 - b;
      ctx.strokeStyle = c.hi;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx * b + 1, ry * b + 1, 0, 0, TAU);
      ctx.stroke();
      ctx.globalAlpha = 1;
      pos.forEach((p, i) => {
        if (i === s.origin) return;
        const q: Pt = [lerp(cx, p[0], b), lerp(cy, p[1], b)];
        path(ctx, [[cx, cy], q]);
        ctx.strokeStyle = c.edge;
        ctx.stroke();
        ctx.fillStyle = c.hi;
        ctx.fillRect(q[0] - 1.5, q[1] - 1.5, 3, 3);
        if (b >= 1) s.flash[i] = 1;
      });
    }

    // clients
    pos.forEach(([x, y], i) => {
      s.flash[i] = Math.max(0, s.flash[i] - f.dt * 2.2);
      const col = i === s.origin ? c.hi : s.flash[i] > 0.3 ? c.hi : i === near && f.hovering ? c.edge : c.mid;
      box(f, x - sz / 2, y - sz / 2, sz, sz, col);
      if (s.flash[i] > 0) {
        ctx.globalAlpha = s.flash[i];
        ctx.fillStyle = c.hi;
        ctx.fillRect(x - 1.5, y - 1.5, 3, 3);
        ctx.globalAlpha = 1;
      }
      text(f, `c${i + 1}`, x, y + sz / 2 + fs * 0.9, c.edge, fs * 0.8, "center");
    });

    // hub
    const hw = w * 0.17;
    const hh = h * 0.13;
    box(f, cx - hw / 2, cy - hh / 2, hw, hh, c.hi);
    corners(f, cx - hw / 2, cy - hh / 2, hw, hh, c.mid);
    text(f, "BID", cx, cy - hh * 0.2, c.edge, fs * 0.8, "center");
    text(f, `#${String(s.count).padStart(4, "0")}`, cx, cy + hh * 0.18, c.hi, fs, "center");

    text(f, "PUB / SUB", 12, 14, c.edge, fs);
    text(f, `fan-out ${String(M - 1).padStart(2, "0")}`, w - 12, 14, c.edge, fs, "right");
  },
});

/* ========================================================== P.02 TERMINAL
   An editor window. The pointer's height picks a line; it slides out and
   brightens, its neighbours follow. A cursor blinks on the last line. */

type Line = { indent: number; segs: number[] };

const terminal = define<{ lines: Line[] }>({
  aspect: 5 / 4,
  init: () => {
    const r = rng(7);
    const lines: Line[] = [];
    let indent = 0;
    for (let i = 0; i < 13; i++) {
      const segs = Array.from({ length: 1 + Math.floor(r() * 3) }, () => 0.06 + r() * 0.2);
      lines.push({ indent, segs });
      indent = clamp(indent + (r() < 0.35 ? 1 : r() < 0.4 ? -1 : 0), 0, 3);
    }
    return { lines };
  },
  idle: (t, w, h) => [w * 0.5, h * (0.52 + 0.3 * Math.sin(t * 0.55))],
  draw(f) {
    const { ctx, w, h, t, c, s } = f;
    const fs = fontSize(w);
    const X = w * 0.08;
    const Y = h * 0.09;
    const W = w * 0.84;
    const H = h * 0.82;
    const bar = fs * 2.4;
    box(f, X, Y, W, H, c.edge);
    corners(f, X, Y, W, H, c.mid);
    path(ctx, [[X, Y + bar], [X + W, Y + bar]]);
    ctx.strokeStyle = c.mid;
    ctx.stroke();
    for (let k = 0; k < 3; k++) {
      ctx.strokeStyle = c.mid;
      ctx.strokeRect(X + 10 + k * 10, Y + bar / 2 - 3, 6, 6);
    }
    text(f, "lab — main.py", X + W / 2, Y + bar / 2, c.edge, fs * 0.9, "center");

    const status = fs * 2;
    const top = Y + bar + 6;
    const L = s.lines.length;
    const lh = (H - bar - status - 12) / L;
    const gut = fs * 3;
    const row = (f.py - top) / lh - 0.5;
    const sigma = 0.6 + 1.6 * f.intensity;

    s.lines.forEach((ln, i) => {
      const d = i - row;
      const k = Math.exp(-(d * d) / (2 * sigma * sigma));
      const y = top + (i + 0.5) * lh;
      const shift = k * fs * 1.6;
      const col = k > 0.7 ? c.hi : k > 0.3 ? c.edge : c.mid;
      text(f, String(i + 1).padStart(2, "0"), X + gut - 8, y, k > 0.7 ? c.hi : c.lo, fs * 0.85, "right");
      let x = X + gut + 6 + ln.indent * fs * 1.4 + shift;
      const bh = Math.max(3, lh * 0.34);
      ctx.strokeStyle = col;
      ln.segs.forEach((sw) => {
        const segW = sw * W;
        if (x + segW < X + W - 10) ctx.strokeRect(x, y - bh / 2, segW, bh);
        x += segW + fs * 0.7;
      });
      if (i === L - 1 && Math.floor(t * 2) % 2 === 0 && x < X + W - 14) {
        ctx.fillStyle = c.hi;
        ctx.fillRect(x, y - bh / 2 - 1, fs * 0.6, bh + 2);
      }
    });

    const sy = Y + H - status;
    path(ctx, [[X, sy], [X + W, sy]]);
    ctx.strokeStyle = c.mid;
    ctx.stroke();
    const ln = clamp(Math.round(row) + 1, 1, L);
    text(f, `PY · TS · JAVA`, X + 10, sy + status / 2, c.edge, fs * 0.85);
    text(f, `LN ${String(ln).padStart(2, "0")}`, X + W - 10, sy + status / 2, c.hi, fs * 0.85, "right");
  },
});

/* ========================================================== P.03 FRONTIER
   A real breadth-first search over a fixed graph. The frontier spreads from
   S level by level until it reaches the node under the pointer, then the
   shortest path is traced back. */

type Graph = { pos: Pt[]; adj: number[][]; edges: [number, number][]; dist: number[]; parent: number[]; src: number };

function buildGraph(): Graph {
  const C = 9;
  const R = 6;
  const r = rng(23);
  const pos: Pt[] = [];
  for (let j = 0; j < R; j++)
    for (let i = 0; i < C; i++) pos.push([i / (C - 1) + (r() - 0.5) * 0.05, j / (R - 1) + (r() - 0.5) * 0.08]);
  const adj: number[][] = pos.map(() => []);
  const edges: [number, number][] = [];
  const link = (a: number, b: number) => {
    adj[a].push(b);
    adj[b].push(a);
    edges.push([a, b]);
  };
  for (let j = 0; j < R; j++)
    for (let i = 0; i < C; i++) {
      const id = j * C + i;
      if (i < C - 1 && r() < 0.72) link(id, id + 1);
      if (j < R - 1 && r() < 0.62) link(id, id + C);
      if (i < C - 1 && j < R - 1 && r() < 0.14) link(id, id + C + 1);
    }
  const src = 2 * C;
  const dist = pos.map(() => -1);
  const parent = pos.map(() => -1);
  dist[src] = 0;
  const q = [src];
  while (q.length) {
    const u = q.shift()!;
    for (const v of adj[u])
      if (dist[v] < 0) {
        dist[v] = dist[u] + 1;
        parent[v] = u;
        q.push(v);
      }
  }
  return { pos, adj, edges, dist, parent, src };
}

const frontier = define<{ g: Graph; target: number; wt: number }>({
  aspect: 5 / 4,
  init: () => ({ g: buildGraph(), target: -1, wt: 0 }),
  draw(f) {
    const { ctx, w, h, t, c, s } = f;
    const { g } = s;
    const fs = fontSize(w);
    const P = (p: Pt): Pt => [w * (0.09 + 0.82 * p[0]), h * (0.16 + 0.66 * p[1])];
    const reach = g.pos.map((_, i) => i).filter((i) => g.dist[i] > 0);

    let target: number;
    if (f.hovering) {
      let best = Infinity;
      target = reach[0];
      for (const i of reach) {
        const [x, y] = P(g.pos[i]);
        const d = Math.hypot(x - f.px, y - f.py);
        if (d < best) {
          best = d;
          target = i;
        }
      }
    } else {
      const deep = reach.filter((i) => g.dist[i] >= 4);
      const pool = deep.length ? deep : reach;
      target = pool[(Math.floor(t / 4.2) * 7) % pool.length];
    }
    if (target !== s.target) {
      s.target = target;
      s.wt = 0;
    }
    const maxd = g.dist[target];
    s.wt = f.reduced ? maxd + 1 : s.wt + f.dt * (2.2 + 5 * f.intensity);
    const wt = s.wt;

    // edges
    g.edges.forEach(([a, b]) => {
      const on = g.dist[a] >= 0 && g.dist[b] >= 0 && Math.max(g.dist[a], g.dist[b]) <= wt;
      path(ctx, [P(g.pos[a]), P(g.pos[b])]);
      ctx.strokeStyle = on ? c.mid : c.lo;
      ctx.stroke();
    });

    // shortest path
    const onPath = new Set<number>();
    if (wt >= maxd) {
      const chain: Pt[] = [];
      for (let v = target; v >= 0; v = g.parent[v]) {
        onPath.add(v);
        chain.push(P(g.pos[v]));
      }
      chain.reverse();
      const reveal = clamp((wt - maxd) / 1.2, 0, 1);
      const pts: Pt[] = [chain[0]];
      const n = (chain.length - 1) * reveal;
      for (let k = 1; k <= Math.floor(n); k++) pts.push(chain[k]);
      if (n % 1 > 0 && Math.ceil(n) < chain.length) {
        const a = chain[Math.floor(n)];
        const b = chain[Math.ceil(n)];
        pts.push([lerp(a[0], b[0], n % 1), lerp(a[1], b[1], n % 1)]);
      }
      if (pts.length > 1) {
        path(ctx, pts);
        ctx.strokeStyle = c.hi;
        ctx.lineWidth = c.stroke * 1.6;
        ctx.stroke();
        ctx.lineWidth = c.stroke;
      }
    }

    // nodes
    const rad = Math.max(2.2, w * 0.007);
    g.pos.forEach((p, i) => {
      const [x, y] = P(p);
      const d = g.dist[i];
      const seen = d >= 0 && d <= wt;
      const front = d >= 0 && d > wt - 1 && d <= wt && wt <= maxd + 0.01;
      ctx.beginPath();
      ctx.arc(x, y, rad, 0, TAU);
      ctx.fillStyle = onPath.has(i) && wt >= maxd ? c.hi : c.plate;
      ctx.fill();
      ctx.strokeStyle = front ? c.hi : seen ? c.edge : c.mid;
      ctx.stroke();
      if (front) {
        const k = wt % 1;
        ctx.globalAlpha = 1 - k;
        ctx.beginPath();
        ctx.arc(x, y, rad + 2 + k * 7, 0, TAU);
        ctx.strokeStyle = c.hi;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    });

    const [sx, sy] = P(g.pos[g.src]);
    box(f, sx - 6, sy - 6, 12, 12, c.hi);
    text(f, "S", sx, sy, c.hi, fs * 0.8, "center");
    const [tx, ty] = P(g.pos[target]);
    ctx.strokeStyle = c.hi;
    ctx.beginPath();
    ctx.arc(tx, ty, rad + 5, 0, TAU);
    ctx.stroke();
    text(f, "T", tx, ty - rad - 12, c.hi, fs * 0.8, "center");

    const visited = g.dist.filter((d) => d >= 0 && d <= Math.min(wt, maxd)).length;
    text(f, "BREADTH-FIRST", 12, 14, c.edge, fs);
    text(f, `depth ${String(Math.min(Math.floor(wt), maxd)).padStart(2, "0")}/${String(maxd).padStart(2, "0")}`, w - 12, 14, wt >= maxd ? c.hi : c.edge, fs, "right");
    text(f, `visited ${String(visited).padStart(2, "0")} · path ${wt >= maxd ? maxd + 1 : "—"}`, 12, h - 14, c.edge, fs);
  },
});

/* ============================================================ P.04 REFLOW
   A wireframe page in a browser frame. Moving across resizes the viewport;
   the grid reflows between three, two and one column on springs. */

type Rect4 = { x: Spring; y: Spring; w: Spring; h: Spring };

const reflow = define<{ cards: Rect4[]; ready: boolean }>({
  aspect: 5 / 4,
  init: () => ({
    cards: Array.from({ length: 6 }, () => ({
      x: { x: 0, v: 0 },
      y: { x: 0, v: 0 },
      w: { x: 0, v: 0 },
      h: { x: 0, v: 0 },
    })),
    ready: false,
  }),
  idle: (t, w, h) => [w * (0.5 + 0.42 * Math.sin(t * 0.45)), h * 0.5],
  draw(f) {
    const { ctx, w, h, c, s } = f;
    const fs = fontSize(w);
    const u = clamp((f.px - w * 0.1) / (w * 0.8), 0, 1);
    const fw = w * lerp(0.36, 0.92, u);
    const X = (w - fw) / 2;
    const Y = h * 0.1;
    const H = h * 0.72;
    const bar = fs * 2.2;

    box(f, X, Y, fw, H, c.edge);
    path(ctx, [[X, Y + bar], [X + fw, Y + bar]]);
    ctx.strokeStyle = c.mid;
    ctx.stroke();
    for (let k = 0; k < 3; k++) ctx.strokeRect(X + 8 + k * 9, Y + bar / 2 - 2.5, 5, 5);
    const urlX = X + 40;
    const urlW = fw - 50;
    if (urlW > 40) {
      ctx.strokeRect(urlX, Y + bar * 0.22, urlW, bar * 0.56);
      f.ctx.font = `${fs * 0.8}px ${c.mono}`;
      if (f.ctx.measureText("careercraft.app").width < urlW - 10)
        text(f, "careercraft.app", urlX + 6, Y + bar / 2, c.edge, fs * 0.8);
    }

    const cols = fw > w * 0.7 ? 3 : fw > w * 0.5 ? 2 : 1;
    const pad = 10;
    const cx = X + pad;
    const cwid = fw - pad * 2;
    let y = Y + bar + pad;

    // nav
    ctx.strokeStyle = c.mid;
    ctx.strokeRect(cx, y, fs * 3, fs * 0.9);
    for (let k = 0; k < 3; k++) {
      if (cols > 1) {
        // menu links
        path(ctx, [[cx + cwid - (k + 1) * fs * 2.6, y + fs * 0.45], [cx + cwid - k * fs * 2.6 - fs * 0.8, y + fs * 0.45]]);
      } else {
        // collapsed into a hamburger
        path(ctx, [[cx + cwid - fs * 1.4, y + k * 3.5], [cx + cwid, y + k * 3.5]]);
      }
      ctx.stroke();
    }
    y += fs * 0.9 + pad;

    // hero
    const heroH = H * (cols === 1 ? 0.22 : 0.18);
    ctx.strokeStyle = c.edge;
    ctx.strokeRect(cx, y, cwid, heroH);
    ctx.strokeStyle = c.mid;
    path(ctx, [[cx + 8, y + heroH * 0.38], [cx + 8 + cwid * 0.55, y + heroH * 0.38]]);
    ctx.stroke();
    path(ctx, [[cx + 8, y + heroH * 0.62], [cx + 8 + cwid * 0.35, y + heroH * 0.62]]);
    ctx.stroke();
    y += heroH + pad;

    // grid
    const gap = 6;
    const cardW = (cwid - gap * (cols - 1)) / cols;
    const cardH = cols === 1 ? H * 0.13 : H * 0.2;
    const k = 120 + 220 * f.intensity;
    ctx.save();
    ctx.beginPath();
    ctx.rect(X + 1, Y + bar + 1, fw - 2, H - bar - 2);
    ctx.clip();
    s.cards.forEach((cd, i) => {
      const tx = cx + (i % cols) * (cardW + gap);
      const ty = y + Math.floor(i / cols) * (cardH + gap);
      const dt = s.ready ? f.dt : 0;
      spring(cd.x, tx, k, dt);
      spring(cd.y, ty, k, dt);
      spring(cd.w, cardW, k, dt);
      spring(cd.h, cardH, k, dt);
      ctx.strokeStyle = i === 0 ? c.hi : c.mid;
      ctx.fillStyle = c.plate;
      ctx.fillRect(cd.x.x, cd.y.x, cd.w.x, cd.h.x);
      ctx.strokeRect(cd.x.x, cd.y.x, cd.w.x, cd.h.x);
      ctx.strokeStyle = c.lo;
      path(ctx, [[cd.x.x + 6, cd.y.x + cd.h.x - 8], [cd.x.x + cd.w.x * 0.6, cd.y.x + cd.h.x - 8]]);
      ctx.stroke();
    });
    ctx.restore();
    s.ready = true;

    // ruler with breakpoints
    const ry = h * 0.9;
    ctx.strokeStyle = c.mid;
    path(ctx, [[w * 0.04, ry], [w * 0.96, ry]]);
    ctx.stroke();
    for (const [frac, name] of [
      [0.5, "md"],
      [0.7, "lg"],
    ] as const) {
      const bx = (w - w * frac) / 2;
      for (const x of [bx, w - bx]) {
        path(ctx, [[x, ry - 4], [x, ry + 4]]);
        ctx.stroke();
      }
      text(f, name, w - bx + 4, ry - 7, c.edge, fs * 0.8);
    }
    ctx.strokeStyle = c.hi;
    for (const x of [X, X + fw]) {
      path(ctx, [[x, ry - 7], [x, ry + 7]]);
      ctx.stroke();
    }
    path(ctx, [[X, ry], [X + fw, ry]]);
    ctx.stroke();

    const px = Math.round(lerp(360, 1440, u) / 8) * 8;
    text(f, "VIEWPORT", 12, 14, c.edge, fs);
    text(f, `${px}px · ${cols} col`, w - 12, 14, c.hi, fs, "right");
  },
});

/* ============================================================ 04 CARRIER
   A scope on the contact line. Pointer across sets the frequency, height
   sets the amplitude; earlier sweeps linger as an afterglow. */

const carrier = define<Record<string, never>>({
  aspect: 5 / 4,
  init: () => ({}),
  idle: wander(0.21, 0.33, 0.3, 0.25),
  draw(f) {
    const { ctx, w, h, t, c } = f;
    const fs = fontSize(w);
    const X = w * 0.06;
    const Y = h * 0.1;
    const W = w * 0.88;
    const H = h * 0.68;

    box(f, X, Y, W, H, c.edge);
    corners(f, X, Y, W, H, c.mid);
    ctx.strokeStyle = c.lo;
    ctx.beginPath();
    for (let i = 1; i < 10; i++) {
      ctx.moveTo(X + (W * i) / 10, Y);
      ctx.lineTo(X + (W * i) / 10, Y + H);
    }
    for (let j = 1; j < 8; j++) {
      ctx.moveTo(X, Y + (H * j) / 8);
      ctx.lineTo(X + W, Y + (H * j) / 8);
    }
    ctx.stroke();
    ctx.strokeStyle = c.mid;
    path(ctx, [[X, Y + H / 2], [X + W, Y + H / 2]]);
    ctx.stroke();
    path(ctx, [[X + W / 2, Y], [X + W / 2, Y + H]]);
    ctx.stroke();

    const u = clamp((f.px - X) / W, 0, 1);
    const v = clamp((f.py - Y) / H, 0, 1);
    const freq = 1 + 4 * u;
    const amp = (0.12 + 0.76 * (1 - Math.abs(v - 0.5) * 2)) * (0.55 + 0.45 * f.intensity);

    const sweep = (tt: number) => {
      const pts: Pt[] = [];
      const N = 140;
      for (let i = 0; i <= N; i++) {
        const x = i / N;
        const env = Math.sin(Math.PI * x);
        const y = Math.sin(TAU * freq * x - tt * 3) * amp * env + Math.sin(TAU * 11 * x + tt * 5) * 0.03 * env;
        pts.push([X + x * W, Y + H / 2 - (y * H) / 2]);
      }
      return pts;
    };
    const ghosts = f.reduced ? 0 : 4;
    for (let g = ghosts; g >= 1; g--) {
      ctx.globalAlpha = 0.35 * (1 - g / (ghosts + 1));
      path(ctx, sweep(t - g * (0.05 + 0.08 * f.intensity)));
      ctx.strokeStyle = c.edge;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    path(ctx, sweep(t));
    ctx.strokeStyle = c.hi;
    ctx.stroke();

    if (f.presence > 0.05) {
      ctx.globalAlpha = f.presence;
      ctx.setLineDash([2, 3]);
      ctx.strokeStyle = c.mid;
      path(ctx, [[f.px, Y], [f.px, Y + H]]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    }

    text(f, "CH1", X + 8, Y + 12, c.edge, fs * 0.9);
    text(f, `f ${freq.toFixed(2)}  A ${amp.toFixed(2)}`, X, Y + H + fs * 1.8, c.hi, fs);
    text(f, "LINK · OPEN", X + W, Y + H + fs * 1.8, c.edge, fs, "right");
  },
});

export const sketches = {
  contour,
  schematic,
  tray,
  broadcast,
  terminal,
  frontier,
  reflow,
  carrier,
};

export type SketchName = keyof typeof sketches;
