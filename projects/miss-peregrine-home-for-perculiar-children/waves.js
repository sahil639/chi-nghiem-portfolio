// Slow, branching waves for the green shapes.
const SPEED = 1;      // 0.5 = slower, 2 = faster
const SWAY = 20;      // how far the big shapes drift
const NS = 'http://www.w3.org/2000/svg';
const $ = id => document.getElementById(id);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

// One smooth field moves everything, so branches stay attached to the big shape.
function drift(x, y, t, amp, k) {
  return [
    x + amp * (Math.sin(y * .0052 * k + t * .34) + .6 * Math.sin(x * .0085 * k - t * .23 + 1)),
    y + amp * (Math.sin(x * .0060 * k - t * .29 + 2) + .6 * Math.sin(y * .0090 * k + t * .19)),
  ];
}
const f = n => n.toFixed(1);

// Big shapes: read the drawn path once, then nudge its points.
function shape(id, amp, k, fade) {
  const el = $(id), parts = el.getAttribute('d').match(/[A-Z]|-?[\d.]+/g);
  return { el, build(t) {
    let out = '';
    for (let i = 0; i < parts.length; i++) {
      if (/[A-Z]/.test(parts[i])) { out += parts[i]; continue; }
      const x = +parts[i], y = +parts[++i];
      const [a, b] = drift(x, y, t, amp * (fade ? fade(y) : 1), k);
      out += `${f(a)} ${f(b)} `;
    }
    return out;
  } };
}
const heroFade = y => Math.max(0, Math.min(1, (1500 - y) / 500));
const hero = shape('Hero wave', SWAY, 1, heroFade);
const frame = shape('Wavy frame', 7, 2.2);
const band = shape('Wavy band', 8, 2);

// Vines: [x, y, angle, length, curl, root width]. They grow out, then breathe and sway.
const seeds = [
  [425, 130, 205, 150, 3.2, 17], [462, 40, 165, 95, -3, 12],
  [545, 200, -40, 120, -3.2, 15], [530, 60, 20, 95, 3.2, 12],
  [850, 190, 215, 120, 3.2, 15], [870, 60, 160, 95, -3.2, 12],
  [985, 130, -25, 150, -3.2, 17], [965, 270, 40, 120, 3.2, 15],
  [60, 232, -65, 115, 3.1, 14], [130, 300, 95, 140, -3.2, 16],
  [345, 470, 175, 135, 3.2, 17], [372, 670, 190, 130, -3.2, 16],
  [1265, 330, 95, 140, 3.2, 16], [1370, 300, -110, 115, -3.1, 14],
  [1065, 480, 5, 135, -3.2, 17], [1030, 670, -10, 130, 3.2, 16],
];
const branches = seeds.map(([x, y, a, len, curl, w], i) => {
  a *= Math.PI / 180;
  // start a little inside the green, so the join never shows
  return { x: x - Math.cos(a) * 26, y: y - Math.sin(a) * 26, a, len: len + 26, curl, w, i,
    kids: [{ at: .42, turn: -Math.sign(curl) * .55, len: len * .62, curl: -curl * 1.05, w: w * .55, i: i + .5 }] };
});
function limb(x, y, a, b, t, grow) {
  const N = 28, L = [], R = [], mid = [], step = b.len * grow / N;
  for (let n = 0; n <= N; n++) {
    const s = n / N, w = Math.max(.9, b.w * (.62 * Math.pow(1 - s, 1.1) + .5 * Math.exp(-s * 7))) * Math.min(1, grow * 1.4);
    const nx = -Math.sin(a), ny = Math.cos(a);
    L.push([x + nx * w, y + ny * w]); R.push([x - nx * w, y - ny * w]); mid.push([x, y, a]);
    // almost straight at the root, curling up towards the tip
    a += (b.curl * 2.6 * s * s + .45 * Math.sin(t * .45 + s * 2.5 + b.i * 1.9)) / N;
    x += Math.cos(a) * step; y += Math.sin(a) * step;
  }
  const p = L.concat(R.reverse());
  return { d: 'M' + p.map(q => `${f(q[0])} ${f(q[1])}`).join('L') + 'Z', mid };
}
const ease = v => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
const branchEl = $('Branches').appendChild(document.createElementNS(NS, 'path'));
branchEl.setAttribute('stroke-linejoin', 'round');
function drawBranches(t) {
  let d = '';
  for (const b of branches) {
    const [x, y] = drift(b.x, b.y, t, SWAY * heroFade(b.y), 1);
    const breathe = .86 + .14 * Math.sin(t * .27 + b.i * 1.7);
    const g = still ? 1 : ease((t - .4 - (b.i % 7) * .45) / 6) * breathe;
    if (g < .02) continue;
    const m = limb(x, y, b.a, b, t, g); d += m.d;
    for (const k of b.kids) {
      const kg = still ? 1 : ease((t - 3 - (b.i % 7) * .45) / 6) * breathe;
      if (kg < .05) continue;
      const [kx, ky, ka] = m.mid[Math.round(k.at * 28)];
      d += limb(kx, ky, ka + k.turn, k, t, kg).d;
    }
  }
  branchEl.setAttribute('d', d);
}

// Lines running out along each stream, like the hand-drawn strokes in the board game art.
const streams = [
  [[640, 660], [480, 520, 565, 380, 490, 250], [440, 150, 460, 60, 460, -90]],
  [[770, 660], [930, 520, 840, 380, 895, 250], [960, 150, 950, 60, 945, -90]],
  [[600, 660], [420, 470, 320, 440, 225, 330], [160, 262, 60, 265, -90, 250]],
  [[810, 660], [980, 470, 1080, 440, 1200, 375], [1290, 325, 1340, 320, 1490, 295]],
  [[600, 720], [470, 960, 260, 780, 90, 830], [30, 850, -20, 850, -90, 850]],
  [[800, 720], [930, 960, 1140, 780, 1310, 830], [1370, 850, 1420, 850, 1490, 850]],
];
const lines = [];
streams.forEach((s, si) => {
  const pts = []; let [x0, y0] = s[0];
  for (const [a, b, c, d, e, g] of s.slice(1)) {
    for (let n = 0; n < 16; n++) { const u = n / 16, v = 1 - u; pts.push([v*v*v*x0 + 3*v*v*u*a + 3*v*u*u*c + u*u*u*e, v*v*v*y0 + 3*v*v*u*b + 3*v*u*u*d + u*u*u*g]); }
    x0 = e; y0 = g;
  }
  pts.push([x0, y0]);
  for (let o = -3; o <= 3; o++) {
    const el = $('Lines').appendChild(document.createElementNS(NS, 'path'));
    el.setAttribute('stroke-width', o % 2 ? 1.8 : 2.8); el.setAttribute('opacity', o % 2 ? .45 : .7);
    el.setAttribute('stroke-dasharray', `${120 + 37 * ((o + si + 9) % 4)} 34 ${50 + 21 * ((o + 5) % 3)} 26`);
    const off = pts.map((p, i) => {
      const q = pts[Math.min(i + 1, pts.length - 1)], r = pts[Math.max(i - 1, 0)], h = Math.hypot(q[0] - r[0], q[1] - r[1]) || 1;
      const w = o * (si > 3 ? 22 : 15) * (.3 + .7 * i / pts.length);
      return [p[0] - (q[1] - r[1]) / h * w, p[1] + (q[0] - r[0]) / h * w];
    });
    lines.push({ el, off, o, si });
  }
});
function drawLines(t) {
  for (const { el, off, o, si } of lines) {
    el.setAttribute('d', 'M' + off.map(([x, y], i) => { const [a, b] = drift(x, y, t, SWAY, 1); const w = 3 * Math.sin(i * .55 + t * .6 + o * 1.3 + si); return `${f(a + w)} ${f(b + w)}`; }).join('L'));
    el.setAttribute('stroke-dashoffset', f(-t * (7 + Math.abs(o)) + o * 60));
  }
}

function draw(t) {
  const seen = el => { const r = el.getBoundingClientRect(); return r.bottom > -100 && r.top < innerHeight + 100; };
  if (still || seen(hero.el)) {
    const d = hero.build(t);
    hero.el.setAttribute('d', d); $('clip').setAttribute('d', d);
    drawBranches(t); drawLines(t);
  }
  for (const s of [frame, band]) if (still || seen(s.el)) s.el.setAttribute('d', s.build(t));
}
if (still) draw(0);
else {
  let start, last = 0;
  requestAnimationFrame(function loop(now) {
    start ??= now;
    if (now - last > 30) { last = now; draw((now - start) / 1000 * SPEED); }
    requestAnimationFrame(loop);
  });
}
