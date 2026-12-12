'use client';

/**
 * PageLoader.tsx  (Next.js App Router, client component)
 *
 *   npm i gsap
 *
 * Usage
 *   1) Route loader:   app/loading.tsx  ->  export default function Loading() { return <PageLoader />; }
 *   2) Controlled:     <PageLoader loading={isLoading} />   (stripes lift away when it turns false)
 *
 * While it is on screen the three buildings morph into each other in an endless loop,
 * no matter how long loading takes.
 */

import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';


/* ───────────────────────────── shapes ─────────────────────────────
   Every stroke is: 1 start point + exactly 8 cubic curves. Because all strokes share that
   structure, any line can flow into any other without jumps. Corners are real rounded
   curves (not sharp joins), which is what makes the morph feel soft and premium. */

type Pt = [number, number];
type Seg = [number, number, number, number, number, number];
type Shape = { start: Pt; segs: Seg[] };
type ShapeName = 'house' | 'apartment' | 'villa';

const K = 0.5523; // circle-from-cubic constant
const N = 8; // curves per stroke
const r1 = (n: number) => Math.round(n * 10) / 10;

const lineSeg = (a: Pt, b: Pt): Seg => [
  a[0] + (b[0] - a[0]) / 3, a[1] + (b[1] - a[1]) / 3,
  a[0] + ((b[0] - a[0]) * 2) / 3, a[1] + ((b[1] - a[1]) * 2) / 3,
  b[0], b[1],
];

const cornerSeg = (inn: Pt, p: Pt, out: Pt): Seg => [
  inn[0] + (p[0] - inn[0]) * K, inn[1] + (p[1] - inn[1]) * K,
  out[0] + (p[0] - out[0]) * K, out[1] + (p[1] - out[1]) * K,
  out[0], out[1],
];

const unit = (from: Pt, to: Pt): Pt => {
  const dx = to[0] - from[0], dy = to[1] - from[1], l = Math.hypot(dx, dy);
  return l ? [dx / l, dy / l] : [0, 0];
};

/** Polyline with every inner corner rounded by radius r (closed = also round the first/last corner). */
const poly = (pts: Pt[], r: number, closed = false): Shape => {
  const n = pts.length;
  const nodes = pts.map((p, i) => {
    if (!closed && (i === 0 || i === n - 1)) return { inn: p, out: p, p: null as Pt | null };
    const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
    const d = Math.min(r, Math.hypot(a[0] - p[0], a[1] - p[1]) / 2, Math.hypot(b[0] - p[0], b[1] - p[1]) / 2);
    const ua = unit(p, a), ub = unit(p, b);
    return {
      inn: [p[0] + ua[0] * d, p[1] + ua[1] * d] as Pt,
      out: [p[0] + ub[0] * d, p[1] + ub[1] * d] as Pt,
      p: p as Pt | null,
    };
  });
  const segs: Seg[] = [];
  const start = nodes[0].out;
  let cur = start;
  const walk = (node: (typeof nodes)[number]) => {
    segs.push(lineSeg(cur, node.inn));
    cur = node.inn;
    if (node.p) {
      segs.push(cornerSeg(node.inn, node.p, node.out));
      cur = node.out;
    }
  };
  for (let i = 1; i < n; i++) walk(nodes[i]);
  if (closed) walk(nodes[0]);
  return { start, segs };
};

const rect = (x: number, y: number, w: number, h: number, r: number) =>
  poly([[x, y + h], [x, y], [x + w, y], [x + w, y + h]], r, true);

/** Rounded rectangle with no bottom edge (sits on the ground line). */
const openRect = (x: number, y: number, w: number, h: number, r: number) =>
  poly([[x, y + h], [x, y], [x + w, y], [x + w, y + h]], r);

const arch = (x: number, y: number, w: number, h: number, rb: number): Shape => {
  const r = w / 2, cx = x + r, sy = y + r, b = y + h;
  const c = Math.min(rb, r, Math.max(h - r, 0));
  const start: Pt = [x, b - c];
  return {
    start,
    segs: [
      lineSeg(start, [x, sy]),
      [x, sy - K * r, cx - K * r, y, cx, y],
      [cx + K * r, y, x + w, sy - K * r, x + w, sy],
      lineSeg([x + w, sy], [x + w, b - c]),
      cornerSeg([x + w, b - c], [x + w, b], [x + w - c, b]),
      lineSeg([x + w - c, b], [x + c, b]),
      cornerSeg([x + c, b], [x, b], [x, b - c]),
    ],
  };
};

const archOpen = (x: number, y: number, w: number, h: number): Shape => {
  const r = w / 2, cx = x + r, sy = y + r, b = y + h;
  return {
    start: [x, b],
    segs: [
      lineSeg([x, b], [x, sy]),
      [x, sy - K * r, cx - K * r, y, cx, y],
      [cx + K * r, y, x + w, sy - K * r, x + w, sy],
      lineSeg([x + w, sy], [x + w, b]),
    ],
  };
};

const ellipse = (cx: number, cy: number, rx: number, ry = rx): Shape => {
  const ang = [180, 270, 360, 450, 540].map((d) => (d * Math.PI) / 180);
  const pt = (t: number): Pt => [cx + rx * Math.cos(t), cy + ry * Math.sin(t)];
  const segs = ang.slice(1).map((t1, i) => {
    const t0 = ang[i], k = (4 / 3) * Math.tan((t1 - t0) / 4), p0 = pt(t0), p1 = pt(t1);
    return [
      p0[0] - k * rx * Math.sin(t0), p0[1] + k * ry * Math.cos(t0),
      p1[0] + k * rx * Math.sin(t1), p1[1] - k * ry * Math.cos(t1),
      p1[0], p1[1],
    ] as Seg;
  });
  return { start: pt(ang[0]), segs };
};

const line = (x1: number, y1: number, x2: number, y2: number): Shape => ({
  start: [x1, y1],
  segs: [lineSeg([x1, y1], [x2, y2])],
});

/** Gentle curved twig, drawn out and back so it reads as a single stroke. */
const branch = (x: number, y: number, tx: number, ty: number, bend = 4): Shape => {
  const dx = tx - x, dy = ty - y, l = Math.hypot(dx, dy) || 1;
  const nx = (-dy / l) * bend, ny = (dx / l) * bend;
  const a: Pt = [x + dx / 3 + nx, y + dy / 3 + ny], b: Pt = [x + (dx * 2) / 3 + nx, y + (dy * 2) / 3 + ny];
  return { start: [x, y], segs: [[a[0], a[1], b[0], b[1], tx, ty], [b[0], b[1], a[0], a[1], x, y]] };
};

const leaf = (x: number, y: number, tx: number, ty: number, lift: number, drop: number): Shape => {
  const dx = tx - x, m1: Pt = [(x + tx) / 2, (y + ty) / 2 - lift], m2: Pt = [(x + tx) / 2, (y + ty) / 2 - drop];
  return {
    start: [x, y],
    segs: [
      [x + dx * 0.12, y - lift * 0.7, m1[0] - dx * 0.18, m1[1], m1[0], m1[1]],
      [m1[0] + dx * 0.18, m1[1], tx - dx * 0.08, ty - lift * 0.5, tx, ty],
      [tx - dx * 0.16, ty - drop * 0.8, m2[0] + dx * 0.12, m2[1], m2[0], m2[1]],
      [m2[0] - dx * 0.12, m2[1], x + dx * 0.12, y - drop * 0.5, x, y],
    ],
  };
};

const curveTo = (p0: Pt, p1: Pt, p2: Pt): Shape => ({
  start: p0,
  segs: [[
    p0[0] + ((p1[0] - p0[0]) * 2) / 3, p0[1] + ((p1[1] - p0[1]) * 2) / 3,
    p2[0] + ((p1[0] - p2[0]) * 2) / 3, p2[1] + ((p1[1] - p2[1]) * 2) / 3,
    p2[0], p2[1],
  ]],
});

/** Split one cubic in two (de Casteljau at t = .5) without changing its look. */
const split = (from: Pt, s: Seg): [Seg, Seg] => {
  const m = (a: number, b: number) => (a + b) / 2;
  const ab = [m(from[0], s[0]), m(from[1], s[1])], bc = [m(s[0], s[2]), m(s[1], s[3])], cd = [m(s[2], s[4]), m(s[3], s[5])];
  const abc = [m(ab[0], bc[0]), m(ab[1], bc[1])], bcd = [m(bc[0], cd[0]), m(bc[1], cd[1])];
  const mid = [m(abc[0], bcd[0]), m(abc[1], bcd[1])];
  return [
    [ab[0], ab[1], abc[0], abc[1], mid[0], mid[1]],
    [bcd[0], bcd[1], cd[0], cd[1], s[4], s[5]],
  ];
};

/** Pad any shape to exactly N curves by splitting the longest ones. */
const fit = (shape: Shape): Shape => {
  const segs = shape.segs.slice();
  if (segs.length > N) throw new Error(`PageLoader: a stroke has ${segs.length} curves, max is ${N}`);
  while (segs.length < N) {
    let p = shape.start, best = 0, bestLen = -1, bestStart = p;
    for (let i = 0; i < segs.length; i++) {
      const s = segs[i];
      const len = Math.hypot(s[0] - p[0], s[1] - p[1]) + Math.hypot(s[2] - s[0], s[3] - s[1]) + Math.hypot(s[4] - s[2], s[5] - s[3]);
      if (len > bestLen + 1e-6) { best = i; bestLen = len; bestStart = p; }
      p = [s[4], s[5]];
    }
    segs.splice(best, 1, ...split(bestStart, segs[best]));
  }
  return { start: shape.start, segs };
};

const toD = ({ start, segs }: Shape) =>
  `M${r1(start[0])} ${r1(start[1])}` + segs.map((s) => 'C' + s.map(r1).join(' ')).join('');

const build = (guides: { x1: number; x2: number; y: number }, lit: number[], shapes: Shape[]) => ({
  guides,
  lit,
  d: shapes.map((s) => toD(fit(s))),
});

/* stroke order (same in all three):
   0 body, 1 roof, 2 left wing, 3 right wing, 4 chimney/tank/dome, 5 door, 6 canopy/balcony,
   7-16 windows (zero-size ones are plain lines that "open" into windows),
   17-20 left tree, 21-22 right tree, 23 sun */
const SHAPES: Record<ShapeName, ReturnType<typeof build>> = {
  house: build({ x1: 150, x2: 300, y: 159 }, [7, 8, 9, 23], [
    openRect(150, 159, 150, 109, 14),
    poly([[134, 172], [225, 96], [316, 172]], 16),
    poly([[116, 268], [116, 246], [150, 246]], 10),
    poly([[300, 204], [374, 204], [374, 268]], 12),
    poly([[264, 128.5], [264, 106], [282, 106], [282, 143.5]], 6),
    openRect(210, 214, 30, 54, 8),
    poly([[200, 210], [210, 200], [240, 200], [250, 210]], 8),
    rect(162, 190, 32, 34, 8), rect(256, 190, 32, 34, 8), ellipse(225, 133, 13), rect(313, 222, 48, 46, 10),
    rect(178, 190, 0, 34, 0), rect(162, 207, 32, 0, 0), rect(272, 190, 0, 34, 0), rect(256, 207, 32, 0, 0),
    rect(158, 229, 40, 0, 0), rect(252, 229, 40, 0, 0),
    ellipse(92, 196, 28, 31), line(92, 268, 92, 192), branch(92, 220, 106, 206), branch(92, 208, 79, 195),
    ellipse(416, 238, 15), line(416, 268, 416, 253),
    ellipse(390, 92, 17),
  ]),
  apartment: build({ x1: 168, x2: 312, y: 62 }, [7, 10, 12, 14, 15, 23], [
    openRect(168, 62, 144, 206, 14),
    poly([[160, 62], [160, 51], [320, 51], [320, 62]], 7),
    poly([[108, 268], [108, 138], [168, 138]], 12),
    poly([[312, 170], [372, 170], [372, 268]], 12),
    poly([[252, 51], [252, 32], [286, 32], [286, 51]], 6),
    openRect(224, 234, 32, 34, 8),
    poly([[214, 232], [214, 224], [266, 224], [266, 232]], 6),
    rect(186, 192, 34, 22, 6), rect(260, 192, 34, 22, 6), rect(186, 76, 34, 22, 6), rect(328, 192, 28, 30, 7),
    rect(186, 114, 34, 22, 6), rect(186, 153, 34, 22, 6), rect(260, 114, 34, 22, 6), rect(260, 153, 34, 22, 6),
    rect(124, 160, 28, 30, 7), rect(260, 76, 34, 22, 6),
    ellipse(76, 228, 17, 23), line(76, 268, 76, 236), branch(76, 250, 85, 241), branch(76, 242, 68, 234),
    ellipse(412, 232, 19), line(412, 268, 412, 244),
    ellipse(394, 74, 17),
  ]),
  villa: build({ x1: 172, x2: 308, y: 134 }, [7, 8, 9, 11, 13, 23], [
    openRect(172, 134, 136, 134, 14),
    poly([[157, 134], [188, 108], [292, 108], [323, 134]], 12),
    poly([[96, 268], [96, 186], [86, 186], [108, 168], [172, 168]], 8),
    poly([[308, 168], [372, 168], [394, 186], [384, 186], [384, 268]], 8),
    archOpen(222, 79, 36, 29),
    archOpen(225, 214, 30, 54),
    line(166, 197, 314, 197),
    arch(185, 212, 22, 38, 5), arch(273, 212, 22, 38, 5), arch(229, 144, 22, 40, 5), arch(350, 204, 24, 64, 5),
    arch(185, 148, 22, 36, 5), arch(140, 204, 24, 64, 5), arch(273, 148, 22, 36, 5), arch(318, 204, 24, 64, 5),
    arch(106, 204, 24, 64, 5), arch(234, 88, 12, 16, 3),
    leaf(56, 144, 14, 172, 28, 11), curveTo([44, 268], [38, 200], [56, 144]), leaf(56, 144, 98, 164, 30, 12), leaf(56, 144, 92, 116, 28, 12),
    ellipse(424, 214, 10, 42), line(424, 268, 424, 256),
    ellipse(410, 76, 17),
  ]),
};

const ORDER: ShapeName[] = ['house', 'apartment', 'villa'];
const WORDS = ['house', 'apartment', 'villa'];

/* ───────────────────────────── styles ───────────────────────────── */

const CSS = `
.pl{--pl-paper:#ffffff;--pl-ink:#111111;--pl-accent:#111111;--pl-guide:#d4d4d4;position:fixed;inset:0;z-index:110;overflow:hidden}
.pl-stripe{position:absolute;top:0;bottom:0;width:calc(25% + 1px);background:var(--pl-paper);transform:translateY(105%);will-change:transform}
.pl-stripe::before,.pl-stripe::after{content:"";position:absolute;left:0;right:0;height:28px}
.pl-stripe::before{bottom:100%;background:linear-gradient(to top,rgba(10,20,45,.14),transparent)}
.pl-stripe::after{top:100%;background:linear-gradient(to bottom,rgba(10,20,45,.14),transparent)}
.pl-content{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;opacity:0}
.pl-art{width:min(92vw,620px);height:auto;overflow:visible}
.pl-art path{fill:var(--pl-accent);fill-opacity:0;stroke:var(--pl-ink);stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}
.pl-art path.pl-thin{stroke-width:1.7}
.pl-art path.pl-sun{stroke:var(--pl-accent);stroke-width:2.4}
.pl-art line{stroke-linecap:round}
.pl-guide{stroke:var(--pl-guide);stroke-width:1}
.pl-ground{stroke:var(--pl-guide);stroke-width:3}
.pl-progress{stroke:var(--pl-ink);stroke-width:3}
.pl-caption{display:flex;gap:.35em;margin:0;color:var(--pl-ink);font-weight:600;font-size:clamp(18px,4.6vw,23px);line-height:1.5}
.pl-words{display:grid;overflow:hidden;min-width:5.6em}
.pl-words span{grid-area:1/1}
.pl-loading{display:flex;align-items:baseline;margin:0;color:var(--pl-ink);font-size:14px;font-weight:500;letter-spacing:.08em}
.pl-dots{display:inline-flex;width:1.25em;overflow:hidden;white-space:pre}
.pl-dots span{opacity:1}
.pl-dots span:nth-child(2){animation:pl-dot-two 1.5s steps(1,end) infinite}
.pl-dots span:nth-child(3){animation:pl-dot-three 1.5s steps(1,end) infinite}
@keyframes pl-dot-two{0%,33.333%{opacity:0}33.334%,100%{opacity:1}}
@keyframes pl-dot-three{0%,66.666%{opacity:0}66.667%,100%{opacity:1}}
@media(prefers-reduced-motion:reduce){.pl-art path,.pl-words span,.pl-progress{animation:none!important}.pl-dots span{animation:none!important}.pl-dots span:nth-child(2),.pl-dots span:nth-child(3){opacity:0}}
`;

/* ───────────────────────────── component ───────────────────────────── */

type PageLoaderProps = {
  /** true = loader on screen, false = it leaves. Defaults to true (handy for app/loading.tsx). */
  loading?: boolean;
  /** Minimum seconds the artwork stays visible, so quick loads don't flash. */
  minDuration?: number;
};

export function PageLoader({ loading = true, minDuration = 2 }: PageLoaderProps) {
  const [mounted, setMounted] = useState(loading);
  const [cycle, setCycle] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const loadingRef = useRef(loading);
  const releaseRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    loadingRef.current = loading;
    if (loading) setMounted(true);
    else releaseRef.current?.();
  }, [loading]);

  useEffect(() => {
    const root = rootRef.current;
    if (!mounted || !root) return;

    const stripes = root.querySelectorAll<HTMLElement>('.pl-stripe');
    const content = root.querySelector<HTMLElement>('.pl-content')!;
    const progress = root.querySelector<SVGLineElement>('.pl-progress')!;
    const words = root.querySelectorAll<HTMLElement>('.pl-words span');
    const strokes = Array.from(root.querySelectorAll<SVGPathElement>('.pl-strokes path'));
    const guide = {
      x1: root.querySelector<SVGLineElement>('[data-g="x1"]')!,
      x2: root.querySelector<SVGLineElement>('[data-g="x2"]')!,
      y: root.querySelector<SVGLineElement>('[data-g="y"]')!,
    };
    const guideKeys = ['x1', 'x2', 'y'] as const;
    const guideAttr = (g: { x1: number; x2: number; y: number }) => ({
      x1: { x1: g.x1, x2: g.x1 },
      x2: { x1: g.x2, x2: g.x2 },
      y: { y1: g.y, y2: g.y },
    });

    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const lit = (name: ShapeName) => SHAPES[name].lit.map((i) => strokes[i]);
    const anims: gsap.core.Animation[] = [];
    const track = <T extends gsap.core.Animation>(a: T): T => (anims.push(a), a);
    const wait = (s: number) => new Promise<void>((res) => track(gsap.delayedCall(s, res)));
    let dead = false;

    const prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';

    const resetArt = () => {
      const g = guideAttr(SHAPES.house.guides);
      guideKeys.forEach((k) => gsap.set(guide[k], { attr: g[k] }));
      strokes.forEach((p, i) => {
        p.setAttribute('d', SHAPES.house.d[i]);
        gsap.set(p, { fillOpacity: 0, clearProps: 'strokeDasharray,strokeDashoffset,opacity' });
      });
      words.forEach((w, i) => gsap.set(w, { yPercent: i ? 110 : 0 }));
      gsap.set(progress, { attr: { x1: 20, x2: 20 }, opacity: 0 });
    };

    /* the three buildings morphing forever */
    const makeLoop = () => {
      const tl = track(gsap.timeline({ repeat: -1, paused: true }));
      ORDER.forEach((from, n) => {
        const to = ORDER[(n + 1) % 3], t = n * 1.25, a = SHAPES[from], b = SHAPES[to];
        tl.fromTo(lit(from), { fillOpacity: 1 }, { fillOpacity: 0, duration: 0.2, immediateRender: false }, t + 0.1);
        strokes.forEach((p, i) =>
          tl.fromTo(p, { attr: { d: a.d[i] } },
            { attr: { d: b.d[i] }, duration: 0.8, ease: 'power3.inOut', immediateRender: false }, t + 0.15 + i * 0.008));
        const ga = guideAttr(a.guides), gb = guideAttr(b.guides);
        guideKeys.forEach((k) =>
          tl.fromTo(guide[k], { attr: ga[k] }, { attr: gb[k], duration: 0.85, ease: 'power3.inOut', immediateRender: false }, t + 0.15));
        tl.fromTo(words[n], { yPercent: 0 }, { yPercent: -110, duration: 0.4, ease: 'power3.inOut', immediateRender: false }, t + 0.35);
        tl.fromTo(words[(n + 1) % 3], { yPercent: 110 }, { yPercent: 0, duration: 0.4, ease: 'power3.inOut', immediateRender: false }, t + 0.35);
        tl.fromTo(lit(to), { fillOpacity: 0 }, { fillOpacity: 1, duration: 0.22, stagger: 0.02, immediateRender: false }, t + 1);
      });
      tl.to({}, { duration: 0.001 }, ORDER.length * 1.25); // pad so the last building gets its pause
      return tl;
    };

    /* house draws itself line by line, then the endless morph takes over */
    const playArt = () => {
      const loop = makeLoop();
      const intro = track(gsap.timeline({ onComplete: () => loop.play() }));
      strokes.forEach((p, i) => {
        const len = p.getTotalLength() + 1, at = i * 0.018;
        gsap.set(p, { strokeDasharray: `${len} ${len}`, strokeDashoffset: len, opacity: 0 });
        intro.set(p, { opacity: 1 }, at).to(p, { strokeDashoffset: 0, duration: 0.6, ease: 'power2.inOut' }, at);
      });
      intro.set(strokes, { strokeDasharray: 'none' });
      intro.to(lit('house'), { fillOpacity: 1, duration: 0.2 }, '-=0.2');

      // ground bar that keeps sliding for as long as loading lasts
      track(
        gsap.timeline({ repeat: -1 })
          .set(progress, { opacity: 1, attr: { x1: 20, x2: 20 } })
          .to(progress, { attr: { x2: 460 }, duration: 1.1, ease: 'power2.inOut' })
          .to(progress, { attr: { x1: 460 }, duration: 0.9, ease: 'power2.inOut' }, '-=0.4')
          .to(progress, { opacity: 0, duration: 0.12 }),
      );
    };

    const whenReleased = () =>
      new Promise<void>((res) => {
        releaseRef.current = res;
        if (!loadingRef.current) res();
      });

    const run = async () => {
      resetArt();
      gsap.set(content, { opacity: 0, y: 0 });

      // 1. four stripes rise from the bottom
      if (calm) {
        gsap.set(stripes, { y: 0, yPercent: 0 });
        await track(gsap.fromTo(root, { opacity: 0 }, { opacity: 1, duration: 0.2 }));
      } else {
        await track(gsap.fromTo(stripes, { y: 0, yPercent: 105 },
          { yPercent: 0, duration: 0.65, stagger: 0.08, ease: 'power4.inOut' }));
      }
      if (dead) return;

      // 2. line art loops until loading is finished
      gsap.set(content, { opacity: 1 });
      if (calm) gsap.set(lit('house'), { fillOpacity: 1 });
      else playArt();

      await Promise.all([whenReleased(), wait(minDuration)]);
      while (loadingRef.current && !dead) await whenReleased();
      if (dead) return;

      // 3. art lifts away, stripes leave upwards
      if (calm) {
        await track(gsap.to(root, { opacity: 0, duration: 0.25 }));
      } else {
        await track(gsap.to(content, { opacity: 0, y: -36, duration: 0.3, ease: 'power2.in' }));
        anims.forEach((a) => a.kill());
        await track(gsap.to(stripes, { yPercent: -105, duration: 0.7, stagger: 0.11, ease: 'power4.inOut' }));
      }
      if (dead) return;

      if (loadingRef.current) setCycle((c) => c + 1); // loading came back while leaving
      else setMounted(false);
    };

    run();

    return () => {
      dead = true;
      releaseRef.current = null;
      anims.forEach((a) => a.kill());
      document.documentElement.style.overflow = prevOverflow;
    };
  }, [mounted, cycle, minDuration]);

  if (!mounted) return null;

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
        <div ref={rootRef} className="pl" role="status" aria-live="polite" aria-label="Loading page, finding your next home">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="pl-stripe" style={{ left: `${i * 25}%` }} />
        ))}
        <div className="pl-content">
          <svg className="pl-art" viewBox="0 0 480 290" aria-hidden="true">
            <line className="pl-guide" data-g="x1" x1="150" x2="150" y1="22" y2="282" />
            <line className="pl-guide" data-g="x2" x1="300" x2="300" y1="22" y2="282" />
            <line className="pl-guide" data-g="y" x1="30" x2="450" y1="159" y2="159" />
            <line className="pl-ground" x1="20" x2="460" y1="268" y2="268" />
            <line className="pl-progress" x1="20" x2="20" y1="268" y2="268" />
            <g className="pl-strokes">
              {SHAPES.house.d.map((d, i) => (
                <path key={i} d={d} className={i === 23 ? 'pl-sun' : i >= 7 ? 'pl-thin' : undefined} />
              ))}
            </g>
          </svg>
          <p className="pl-caption" aria-hidden="true">
            Finding your next
            <span className="pl-words">
              {WORDS.map((w) => (
                <span key={w}>{w}</span>
              ))}
            </span>
          </p>
          <p className="pl-loading" aria-hidden="true">
            Loading<span className="pl-dots"><span>.</span><span>.</span><span>.</span></span>
          </p>
        </div>
      </div>
    </>
  );
}
