(() => {
// Bone rig player. All art is Chi's own drawings, cut into parts; bones bend the original pixels. Nothing is redrawn.
const $ = id => document.getElementById(id), { sin, cos, PI, hypot, atan2, max, min, abs, floor } = Math, TAU = PI * 2;
const clamp = (v, a, b) => max(a, min(b, v)), ease = t => (t = clamp(t, 0, 1), t * t * (3 - 2 * t)), lerp = (a, b, t) => a + (b - a) * t;
const bump = (t, a, b, c, d) => ease((t - a) / (b - a)) * (1 - ease((t - c) / (d - c))), back = t => (t = clamp(t, 0, 1), 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2);
const blink = t => { const q = (t % 4.3) - 3.9; return q > 0 && q < .2 ? sin(q / .2 * PI) : 0; };

/* ---------- one rig: bones, springs, skinning ---------- */
class Rig {
  constructor(d) {
    Object.assign(this, d); this.N = d.bones.length; this.B = Object.fromEntries(d.bones.map((b, i) => [b.n, i]));
    const N = this.N; this.M = new Float64Array(N * 6); for (const k of ['rot', 'tx', 'ty', 'sx', 'sy']) this[k] = new Float64Array(N);
    this.S = d.bones.map(b => b.k ? { a: 0, v: 0, px: null, vx: 0, vy: 0, ux: b.ex - b.x, uy: b.ey - b.y, len: hypot(b.ex - b.x, b.ey - b.y) } : null);
    for (const q of d.parts) for (const w of q.w) { const s = w.reduce((a, b) => a + b[1], 0); for (const b of w) b[1] /= s; }
    for (const q of d.parts) q.out = new Float32Array(q.v.length * 2), q.val = new Float32Array(q.v.length).fill(1);
  }
  reset() { for (const k of ['rot', 'tx', 'ty']) this[k].fill(0); this.sx.fill(1); this.sy.fill(1); }
  set(n, o) { const i = this.B[n]; for (const k in o) this[k][i] = o[k]; }
  scale(n, s) { const i = this.B[n]; this.sx[i] = this.sy[i] = s; }
  solve(i) {
    const { bones, M, rot, tx, ty, sx, sy } = this, b = bones[i], c = cos(rot[i]), s = sin(rot[i]), a = c * sx[i], q = s * sx[i], r = -s * sy[i], d = c * sy[i], e = b.x + tx[i] - a * b.x - r * b.y, f = b.y + ty[i] - q * b.x - d * b.y, o = i * 6;
    if (b.p < 0) { M[o] = a; M[o + 1] = q; M[o + 2] = r; M[o + 3] = d; M[o + 4] = e; M[o + 5] = f; return; }
    const p = b.p * 6, A = M[p], Q = M[p + 1], R = M[p + 2], D = M[p + 3];
    M[o] = A * a + R * q; M[o + 1] = Q * a + D * q; M[o + 2] = A * r + R * d; M[o + 3] = Q * r + D * d; M[o + 4] = A * e + R * f + M[p + 4]; M[o + 5] = Q * e + D * f + M[p + 5];
  }
  at(i, x, y) { const o = i * 6, M = this.M; return [M[o] * x + M[o + 2] * y + M[o + 4], M[o + 1] * x + M[o + 3] * y + M[o + 5]]; }
  ang(i) { return atan2(this.M[i * 6 + 1], this.M[i * 6]); }
  reach(a, b, c, X, Y, endRot, give = 1) {            // two-bone IK: joint c lands on X,Y
    const { bones, rot, sx, sy } = this, p = bones[a], q = bones[b], r = bones[c], [hx, hy] = this.at(p.p, p.x, p.y), base = this.ang(p.p);
    const l1 = hypot(q.x - p.x, q.y - p.y), l2 = hypot(r.x - q.x, r.y - q.y), side = Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x)) || 1;
    let d = hypot(X - hx, Y - hy), k = give === 1 ? max(1, d / (l1 + l2 - .02)) : max(give, d / hypot(r.x - p.x, r.y - p.y)); const L1 = l1 * k, L2 = l2 * k; d = max(d, abs(L1 - L2) + .5);
    const g = Math.acos(clamp((d * d + L1 * L1 - L2 * L2) / (2 * d * L1), -1, 1)), dir = atan2(Y - hy, X - hx), a1 = dir - side * g, kx = hx + cos(a1) * L1, ky = hy + sin(a1) * L1, a2 = atan2(Y - ky, X - kx);
    const t1 = a1 - atan2(q.y - p.y, q.x - p.x), t2 = a2 - atan2(r.y - q.y, r.x - q.x);
    rot[a] = t1 - base; sx[a] = sy[a] = k; this.solve(a); rot[b] = t2 - t1; sx[b] = sy[b] = 1; this.solve(b); rot[c] = endRot - t2; sx[c] = sy[c] = 1 / k; this.solve(c);
  }
  spring(i, dt, rest) {                              // hair, tentacles, cloth: they follow late
    const b = this.bones[i], c = this.S[i], [x, y] = this.at(b.p, b.x, b.y); if (c.px === null) { c.px = x; c.py = y; }
    const vx = clamp((x - c.px) / dt, -900, 900), vy = clamp((y - c.py) / dt, -900, 900), ax = clamp((vx - c.vx) / dt, -9000, 9000), ay = clamp((vy - c.vy) / dt, -9000, 9000); c.px = x; c.py = y; c.vx = vx; c.vy = vy;
    const A = this.ang(b.p), wx = cos(A) * c.ux - sin(A) * c.uy, wy = sin(A) * c.ux + cos(A) * c.uy, torque = -(wx * ay - wy * ax) / (c.len * c.len) * b.g * min(1, c.len / 40);
    c.v += (torque - (c.a - rest) * b.k - c.v * b.c) * dt; c.a = clamp(c.a + c.v * dt, -b.lim, b.lim); if (abs(c.a) >= b.lim) c.v *= .5;
  }
  solveAll(dt, t, wind, ik, curl) {
    const speed = this.clock = (this.clock || 0) + dt * lerp(1, wind, .35);
    for (let i = 0; i < this.N; i++) { const b = this.bones[i], h = ik && ik[b.n]; if (h === 0) continue; if (h) { h(i); continue; } if (this.S[i]) { const w = b.w; if (dt) this.spring(i, dt, wind * w[0] * sin(speed * w[1] + w[2]) + (curl && b.ch ? curl(b) : 0)); this.rot[i] += this.S[i].a; } this.solve(i); }
  }
  skin(warp) {
    const [S, ox, oy] = this.place, M = this.M;
    for (const q of this.parts) {
      if (q.sprite || q.hide) continue; const o = q.out;
      for (let i = 0; i < q.v.length; i++) { const x = q.v[i][0], y = q.v[i][1]; let X = 0, Y = 0; for (const [b, w] of q.w[i]) { const m = b * 6; X += w * (M[m] * x + M[m + 2] * y + M[m + 4]); Y += w * (M[m + 1] * x + M[m + 3] * y + M[m + 5]); } if (q.flow) [X, Y] = this.flow(q, i, x, y, X, Y); X = X * S + ox; Y = Y * S + oy; if (warp) { const r = warp(X, Y); X = r[0]; Y = r[1]; q.val[i] = r[2]; } o[i * 2] = X; o[i * 2 + 1] = Y; }
    }
  }
}
const R = Object.fromEntries(Object.entries(RIGS).map(([k, d]) => [k, new Rig(d)]));

/* ---------- the characters: numbers are offsets from the drawing ---------- */
const idleP = t => ({ y: 1 + sin(t * 2.1), hip: .012 * sin(t * 1.05), chest: .018 * sin(t * 1.05 + .8), breath: .5 + .5 * sin(t * 2.1 + .6), neck: .03 * sin(t * 1.05 + 1.5), sh: .03 * sin(t * 1.05 + 1), el: .05 * sin(t * 1.05 + .4), wr: -.05 * sin(t * 1.05) });
const SWAP = 1.5 * PI, SPIN = 4 * PI, GROUND = 1163, HX = 1040;
const CAST = {
  peregrine: {
    title: 'Miss Peregrine', view: [800, 240, 1360, 1185], hit: [880, 380, 1260, 1170],
    rest: { x: 0, y: 0, hip: 0, chest: 0, breath: 0, neck: 0, brow: 0, smile: 0, sh: 0, el: 0, wr: 0, wx: 0, wy: 0, wrot: 0, lx: 0, ly: 0, lr: 0, rx: 0, ry: 0, rr: 0, sq: 0, wind: 1, tw: 0, flap: 0, bh: 0, look: 0, bsq: 0, tuck: 0, blow: 0 },
    moves: {
      'Turn into a bird': { star: 1, len: 8.2, f: t => { const cr = bump(t, .05, .45, .5, .75), i = idleP(t), tw = ease((t - .5) / 1.5) * (1 - ease((t - 6.1) / 1.5)), up = bump(t, 2.2, 2.6, 3.7, 4.2), end = bump(t, 7.45, 7.6, 7.65, 8.1); return { ...i, y: i.y + 20 * cr + 9 * end, sq: .05 * cr + .02 * end, neck: .1 * cr + .06 * end, sh: -.2 * bump(t, .4, .9, 7, 7.7), el: -.25 * bump(t, .4, .9, 7, 7.7), tw, blow: bump(t, .5, 1, 1.6, 2.3) + bump(t, 6, 6.5, 7.2, 7.8), flap: up * (.38 + .5 * sin((t - 2.2) * 13)) + .5 * bump(t, 5.75, 6, 6.2, 6.6), bh: -86 * up - 7 * up * sin((t - 2.2) * 13 + .9), tuck: up, look: -.16 * bump(t, 4.5, 4.7, 5, 5.2) + .13 * bump(t, 5.15, 5.35, 5.6, 5.8) + .05 * sin(t * 2), bsq: .06 * bump(t, 1.9, 2.1, 2.12, 2.3) + .07 * bump(t, 4.15, 4.25, 4.3, 4.6), wind: 1.3, smile: end }; } },
      Idle: { len: 0, f: idleP },
      'Check the watch': { len: 4.6, f: t => { const u = bump(t, .15, .95, 3.4, 4.2), i = idleP(t); return { ...i, chest: i.chest * (1 - u) + .035 * u, neck: .13 * u + .035 * u * sin(t * 5.2) * bump(t, 1.4, 1.8, 2.8, 3.2), sh: .1 * u, el: -.72 * u + i.el, wr: .5 * u, wrot: .16 * u * sin(t * 2.6), brow: 1.6 * bump(t, 1.2, 1.5, 3, 3.4), smile: bump(t, 2, 2.4, 3.6, 4.2), hip: -.02 * u, x: 4 * u }; } },
      'Toss the watch': { len: 2.5, f: t => { const dip = bump(t, .1, .42, .5, .66), up = bump(t, .5, .66, .8, 1.25), k = clamp((t - .6) / 1.08, 0, 1), air = 4 * k * (1 - k), ct = bump(t, 1.62, 1.74, 1.8, 2.25), i = idleP(t); return { ...i, y: 2 + 7 * dip - up + 5 * ct, sh: .1 * dip - .12 * up + .08 * ct, el: .22 * dip - .3 * up + .17 * ct, wr: -.1 * dip + .15 * up - .06 * ct, wy: -150 * air, wx: -6 * air, wrot: TAU * 2 * ease(k * .5 + .25 * k + .25 * k * k), neck: -.17 * bump(t, .65, 1, 1.2, 1.75) + .07 * ct, brow: 2 * bump(t, .6, .8, 1.4, 1.8), smile: bump(t, 1.7, 1.9, 2.2, 2.5), chest: .03 * dip - .025 * up }; } },
      Strut: { len: 0, f: t => { const p = t * 5.4, s = sin(p), L = max(0, s), Q = max(0, -s); return { x: -5 * s, y: 3 + 3.2 * cos(p * 2), hip: .055 * s, chest: -.075 * s, neck: .05 * s, lx: L, ly: -22 * L, lr: -.3 * L, rx: 3 * Q, ry: -22 * Q, rr: .3 * Q, sh: .1 * sin(p + .6), el: .17 * sin(p + .2), wr: -.12 * s, breath: .4, smile: .6 }; } },
      Dance: { len: 0, f: t => { const p = t * 4.6, s = sin(p), c = cos(p * 2); return { x: 11 * s, y: 7 + 5 * c, hip: -.085 * s, chest: .15 * s, neck: -.15 * sin(p - .5), sh: -.18 + .24 * sin(p - .4), el: .12 + .24 * sin(p * 2 - .5), wr: .28 * sin(p * 2), wrot: .3 * sin(p * 2 + .6), lr: .1 * max(0, s), ly: -5 * max(0, s), rr: -.1 * max(0, -s), ry: -5 * max(0, -s), smile: .8, brow: .8 + .8 * c, breath: .5, wind: 1.6 }; } },
      Jump: { len: 1.9, f: t => { const cr = bump(t, .05, .36, .4, .52), a1 = bump(t, .05, .36, .38, .62), a2 = bump(t, .5, .8, .82, 1.1), k = clamp((t - .47) / .62, 0, 1), air = 4 * k * (1 - k), ld = bump(t, 1.05, 1.17, 1.2, 1.6), i = idleP(t), h = -92 * air; return { ...i, y: 2 + 24 * cr + h + 21 * ld, sq: .05 * cr - .035 * air + .045 * ld, chest: .05 * cr - .03 * air + .04 * ld, neck: .09 * cr - .1 * air + .1 * ld, sh: .13 * a1 - .4 * a2 + .14 * ld, el: .17 * a1 - .22 * a2 + .2 * ld, wr: .1 * air, ly: h + 7 * air, ry: h + 7 * air, lx: 5 * air, rx: -5 * air, lr: .5 * air, rr: -.5 * air, brow: 3 * air, smile: air, wy: -10 * bump(t, .85, 1, 1.04, 1.2) }; } },
      Bow: { len: 3, f: t => { const u = bump(t, .15, .95, 1.6, 2.5), i = idleP(t); return { ...i, y: i.y * (1 - u) + 13 * u, hip: .05 * u, chest: .25 * u + i.chest, neck: .2 * u, sh: -.5 * u, el: .42 * u, wr: .1 * u, x: -7 * u, smile: u, rx: 7 * u, sq: .015 * u }; } },
    },
    pose(p, dt, t) {
      const r = R.peregrine, b = r.bones, B = r.B; r.reset();
      r.set('pelvis', { tx: p.x, ty: p.y, rot: p.hip, sx: 1 + p.sq, sy: 1 - p.sq }); r.set('chest', { rot: p.chest }); r.set('breath', { sx: 1 + .03 * p.breath, sy: 1 + .018 * p.breath, ty: -1.2 * p.breath });
      r.set('head', { rot: p.neck, ty: -.7 * p.breath }); r.set('brow', { ty: -p.brow }); r.set('mouth', { sx: 1 + .07 * p.smile, sy: 1 + .05 * p.smile, rot: -.05 * p.smile }); r.set('uarmR', { rot: p.sh }); r.set('farmR', { rot: p.el }); r.set('handR', { rot: p.wr }); r.set('watch', { rot: p.wrot });
      const skip = Object.fromEntries(['shinL', 'footL', 'shinR', 'footR', 'farmL', 'handL'].map(k => [k, 0])), foot = (s, x, y, q) => i => r.reach(i, i + 1, i + 2, b[i + 2].x + x, b[i + 2].y + y, q, .975);
      r.solveAll(dt, t, p.wind, { ...skip, thighL: foot('L', p.lx, p.ly, p.lr), thighR: foot('R', p.rx, p.ry, p.rr), uarmL: i => { const [X, Y] = r.at(B.pelvis, b[i + 2].x, b[i + 2].y); r.reach(i, i + 1, i + 2, X, Y, r.ang(B.pelvis)); },
        watch: i => { const A = r.ang(b[i].p); r.tx[i] = cos(A) * p.wx + sin(A) * p.wy; r.ty[i] = -sin(A) * p.wx + cos(A) * p.wy; r.solve(i); } });
      const k = R.bird; k.reset(); k.set('root', { sx: 1 + p.bsq, sy: 1 - p.bsq }); k.set('body', { ty: p.bh / .56 + 3 * sin(t * 2.2), rot: .1 * p.tuck }); k.set('neck', { rot: p.look * .6 - .08 * p.tuck }); k.set('head', { rot: p.look }); k.set('eye', { sy: 1 - .85 * blink(t + 1) });
      k.set('wing', { rot: p.flap * .95 }); k.set('w1', { rot: p.flap * .5 }); k.set('w2', { rot: p.flap * .45 }); k.set('footB', { ty: p.bh / .56, rot: .25 * p.tuck, tx: -10 * p.tuck }); k.solveAll(dt, t, 1);
    },
    place(p, t) {                                       // she winds up into a ribbon, and the bird unwinds from it
      const on = p.tw > .0005, th = h => SPIN * ease(p.tw * 1.4 - .4 * (1 - clamp(h, 0, 1))), H = q => lerp(780, 424, q); R.bird.off = !on;
      const mk = (h0, x0, sign) => (X, Y) => { const h = (GROUND - Y) / h0, a = th(h), q = ease(clamp(a / SPIN, 0, 1)), w = 1 - .45 * sin(clamp(a / SPIN, 0, 1) * PI), lift = -30 * sin(p.tw * PI); return [HX + (X - x0) * cos(a) * w + 14 * sin(a), GROUND - h * H(q) + lift, sign * (SWAP - a) * 3]; };
      R.peregrine.skin(on ? mk(780, 1062, 1) : null); if (!on) for (const q of R.peregrine.parts) q.val.fill(1); if (on) R.bird.skin(mk(424, 1040, -1));
    },
    draw(p, t) {
      drawRig(R.peregrine); if (!R.bird.off) drawRig(R.bird);
      if (p.blow > .01) for (let i = 0; i < 22; i++) { const s = (i * .618) % 1, u = (t * (.55 + .3 * s) + s * 7) % 1, a = i * 2.4 + t * (5 + 2 * s), rad = (70 + 120 * s) * (.6 + .6 * u) * (.4 + .6 * p.blow), front = sin(a) > 0; sprite(R.peregrine, ['leaf0', 'leaf1', 'leaf2'][i % 3], HX + cos(a) * rad, GROUND - 40 - u * 720 + sin(a) * 26, a * 1.3 + s * 6, (.55 + .5 * s) * (front ? 1 : .75), p.blow * sin(u * PI)); }
    },
  },
  golan: {
    title: 'Dr. Golan', view: [1110, 80, 2045, 1190], hit: [1160, 200, 1900, 1165],
    rest: { x: 0, y: 0, hip: 0, chest: 0, neck: 0, jaw: 0, teeth: 0, wind: 1, curl: 0, shake: 0, aL: 0, aR: 0, hL: 0, hR: 0 },
    moves: {
      'Grow teeth': { star: 1, len: 6, f: t => { const u = bump(t, .25, 1.3, 4.6, 5.5), sn = bump(t, 2.3, 2.42, 2.5, 2.7) + bump(t, 3, 3.12, 3.2, 3.4), g = clamp((t - .9) / 1.3, 0, 1) * (1 - ease((t - 4.7) / .7)), i = CAST.golan.idle(t); return { ...i, chest: i.chest - .07 * u, x: -7 * u, y: 5 * u, neck: -.05 * u - .05 * bump(t, .7, 1.2, 1.5, 2.1) + .05 * sn + .02 * u * sin(t * 3), jaw: .42 * u * (1 - .55 * sn) + .02 * u * sin(t * 9), teeth: g, wind: 1 + 1.3 * u, curl: u, shake: bump(t, .9, 1.3, 1.9, 2.3), aL: .07 * u, aR: -.03 * u, hL: .25 * u, hR: -.1 * u }; } },
      Idle: { len: 0, f: t => CAST.golan.idle(t) },
      'Tentacles go wild': { len: 5, f: t => { const u = bump(t, .1, .9, 3.9, 4.9), i = CAST.golan.idle(t); return { ...i, wind: 1 + 2.1 * u, curl: 1.2 * u * sin(t * 2.2), chest: i.chest - .03 * u, neck: -.06 * u + .03 * sin(t * 2.4) * u, y: 3 * u + 2 * sin(t * 4) * u }; } },
    },
    idle: t => ({ y: 1.5 + 1.5 * sin(t * 1.5), hip: .006 * sin(t * .75), chest: .012 * sin(t * 1.5 + .4), neck: .025 * sin(t * .75 + 1), jaw: 0 }),
    pose(p, dt, t) {
      const r = R.golan, b = r.bones, j = p.shake * 1.6; r.reset(); r.set('hip', { tx: p.x, ty: p.y, rot: p.hip }); r.set('chest', { rot: p.chest }); r.set('head', { rot: p.neck, tx: j * sin(t * 71), ty: j * sin(t * 57) }); r.set('jaw', { rot: -.5 * p.jaw, ty: 22 * p.jaw, tx: -9 * p.jaw });
      r.set('armL', { rot: p.aL }); r.set('armR', { rot: p.aR }); r.set('handL', { rot: p.hL }); r.set('handR', { rot: p.hR });
      for (const q of r.parts) if (/^(up|lo)\d/.test(q.name)) { const n = +q.name[2], k = back(clamp(p.teeth * 1.9 - [.5, .2, 0, .3, .1, .6][q.name[0] === 'u' ? n : n + 1] * 1.4, 0, 1)); q.hide = p.teeth < .02 || k < .03; r.set(q.name, { sy: k, sx: .6 + .4 * k }); }
      r.solveAll(dt, t, p.wind, { shin: 0, foot: 0, thigh: i => r.reach(i, i + 1, i + 2, b[i + 2].x, b[i + 2].y, 0, .985) }, c => p.curl * (/^t[13]/.test(c.ch) ? -.035 : .03) * (c.h % 2 ? 1 : .6) * (c.ch[0] === 't' ? 1 : 0));
    },
  },
  jacob: {
    title: 'Jacob', view: [480, 215, 1180, 1330], hit: [560, 330, 900, 1300],
    rest: { x: 0, y: 0, hip: 0, chest: 0, breath: 0, neck: 0, brow: 0, smile: 0, blink: 0, aF: 0, hF: 0, aB: 0, glow: 0, beam: 0, fly: 0, wind: 1 },
    moves: {
      'Shoot from his eyes': { star: 1, len: 6, f: t => { const i = CAST.jacob.idle(t), s1 = t < 3.2, T0 = s1 ? .75 : 3.6, T1 = s1 ? 2.55 : 4.7, beam = back((t - T0) / .3) * (t > T0 ? 1 : 0), fly = clamp((t - T1) / .42, 0, 1), k1 = bump(t, .75, .85, .9, 1.25) + bump(t, 3.6, 3.7, 3.75, 4.1), k2 = bump(t, 2.5, 2.58, 2.62, 3) + bump(t, 4.65, 4.73, 4.77, 5.2), ch = bump(t, .15, .7, .72, .85) + bump(t, 3.2, 3.55, 3.57, 3.7), on = fly < 1 ? beam : 0; return { ...i, blink: 0, glow: bump(t, .1, .6, 5.1, 5.7), beam: on, fly: on ? fly * fly : 0, neck: i.neck + .06 * ch - .1 * k1 - .07 * k2, chest: i.chest + .03 * ch - .05 * k1 - .035 * k2, x: -4 * k1 - 3 * k2, y: i.y + 5 * ch, brow: 2.5 * bump(t, .5, .8, 4.8, 5.4), aF: -.03 * k1, aB: .12 * k1 + .08 * k2, wind: 1 + 1.5 * bump(t, .7, .9, 4.8, 5.4) }; } },
      Idle: { len: 0, f: t => CAST.jacob.idle(t) },
      'Nod hello': { len: 2.6, f: t => { const i = CAST.jacob.idle(t), u = bump(t, .1, .5, 2, 2.5); return { ...i, neck: i.neck + u * (.05 + .07 * sin(t * 6.5)), brow: 3 * u, smile: u, aF: -.05 * u + .03 * u * sin(t * 6.5), hF: -.18 * u + .1 * u * sin(t * 6.5) }; } },
    },
    idle: t => ({ y: 1.2 + 1.2 * sin(t * 1.9), hip: .008 * sin(t * .95), chest: .014 * sin(t * .95 + .8), breath: .5 + .5 * sin(t * 1.9 + .5), neck: .03 * sin(t * .95 + 1.4), aF: .012 * sin(t * 1.9 + 1), hF: .04 * sin(t * 1.3), aB: .02 * sin(t * .95), blink: blink(t) }),
    pose(p, dt, t) {
      const r = R.jacob, b = r.bones; r.reset(); r.set('pelvis', { tx: p.x, ty: p.y, rot: p.hip }); r.set('chest', { rot: p.chest }); r.set('breath', { sx: 1 + .02 * p.breath, sy: 1 + .012 * p.breath }); r.set('head', { rot: p.neck });
      for (const e of ['eyeL', 'eyeR']) r.set(e, { sy: 1 - .86 * p.blink }); for (const e of ['browL', 'browR']) r.set(e, { ty: -p.brow }); r.set('mouth', { sx: 1 + .06 * p.smile, sy: 1 + .08 * p.smile }); r.set('armF', { rot: p.aF }); r.set('handF', { rot: p.hF }); r.set('armB', { rot: p.aB });
      const w = 1 + .03 * sin(t * 31) + .02 * sin(t * 47), k = max(.02, p.beam), d = 1500 * p.fly; r.set('beam', { sx: k * (1 - .5 * p.fly), sy: k * (1 - .5 * p.fly), tx: d, ty: -.16 * d, rot: .3 * p.fly }); r.set('shard', { sx: w, sy: 2 - w, rot: .025 * sin(t * 9) });
      for (const q of r.parts) { if (q.fx === 'glow') { q.alpha = p.glow * (.85 + .15 * sin(t * 23)); q.hide = p.glow < .01; } if (q.fx === 'beam') { q.alpha = 1 - ease((p.fly - .55) / .45); q.hide = p.beam < .01; } }
      const foot = i => r.reach(i, i + 1, i + 2, b[i + 2].x, b[i + 2].y, 0, .985); r.solveAll(dt, t, p.wind, { shinL: 0, footL: 0, shinR: 0, footR: 0, thighL: foot, thighR: foot });
    },
    draw(p, t) { drawRig(R.jacob); if (p.beam > .3 && p.fly < .02) { const r = R.jacob, [cx, cy] = r.at(r.B.shard, 776, 395); for (let i = 0; i < 9; i++) { const s = (i * .618) % 1, u = (t * (1.1 + s) + s * 5) % 1, a = (i / 9 - .5) * 3.4 + s * .4; sprite(r, 'spark', cx + cos(a) * (30 + 95 * u), cy + sin(a) * (60 + 110 * u), a + t * 3, .5 + .6 * s, sin(u * PI)); } } },
  },
  emma: {
    title: 'Emma', view: [80, 10, 700, 1360], hit: [295, 420, 630, 1330],
    rest: { x: 0, y: 0, hip: 0, chest: 0, breath: 0, neck: 0, brow: 0, smile: 0, blink: 0, sh: 0, el: 0, wr: 0, fire: 0, wind: 1 },
    moves: {
      'Hair on fire': { star: 1, len: 8, f: t => { const i = CAST.emma.idle(t), u = bump(t, .5, 2, 6.3, 7.4), k = bump(t, .1, .5, .55, .9), b = bump(t, .6, 1, 1.4, 2.2); return { ...i, fire: u, neck: i.neck + .07 * k - .08 * b, chest: i.chest - .03 * b, y: i.y + 5 * k - 2 * b, brow: 2.4 * bump(t, .5, .9, 6, 7), smile: u, sh: -.05 * b, el: -.09 * b + .05 * u * sin(t * 2.2), wr: .2 * b + .1 * u * sin(t * 2.2 + 1), wind: 1 + .8 * u }; } },
      Idle: { len: 0, f: t => CAST.emma.idle(t) },
      'Skirt swish': { len: 3.4, f: t => { const u = bump(t, .1, .6, 2.6, 3.3), s = sin(t * 5), i = CAST.emma.idle(t); return { ...i, x: 8 * s * u, hip: .07 * s * u, chest: -.09 * s * u, neck: i.neck + .06 * sin(t * 5 - .6) * u, y: i.y + 3 * u, smile: u, el: .08 * s * u, wr: -.15 * s * u, wind: 1.4 }; } },
    },
    idle: t => ({ y: 1 + sin(t * 2), hip: .012 * sin(t), chest: .016 * sin(t + .8), breath: .5 + .5 * sin(t * 2 + .5), neck: .032 * sin(t + 1.5), sh: .012 * sin(t + .5), el: .035 * sin(t + .2), wr: .07 * sin(t * 1.3), blink: blink(t + 2) }),
    pose(p, dt, t) {
      const r = R.emma, b = r.bones, B = r.B; r.reset(); r.time = t; r.set('pelvis', { tx: p.x, ty: p.y, rot: p.hip }); r.set('chest', { rot: p.chest }); r.set('breath', { sx: 1 + .03 * p.breath, sy: 1 + .015 * p.breath }); r.set('head', { rot: p.neck });
      for (const e of ['eyeL', 'eyeR']) r.set(e, { sy: 1 - .86 * p.blink }); r.set('mouth', { sx: 1 + .08 * p.smile, sy: 1 + .1 * p.smile }); r.set('uarmL', { rot: p.sh }); r.set('farmL', { rot: p.el }); r.set('handL', { rot: p.wr });
      const f = clamp(p.fire, 0, 1), g = .3 + .7 * back(f); r.set('fm', { sx: g * (1 + .015 * sin(t * 5)), sy: g * (1 + .03 * sin(t * 6.3)) }); r.set('fL', { rot: .05 * sin(t * 2.1), sx: 1 + .02 * sin(t * 4.7) }); r.set('fT', { ty: 5 * sin(t * 5.1), sy: 1 + .05 * sin(t * 4.1) }); r.set('fR', { rot: .05 * sin(t * 2.6 + 1) });
      for (const q of r.parts) if (q.fx === 'fire') { q.hide = p.fire < .005; if (!q.hide) for (let i = 0; i < q.r.length; i++) q.val[i] = (p.fire * 1.2 - .02 - q.r[i] + .035 * sin(q.v[i][0] * .09 + t * 7) * (p.fire < .98 ? 1 : 0)) * 14; }
      r.solveAll(dt, t, p.wind, { shin: 0, foot: 0, farmR: 0, handR: 0, thigh: i => r.reach(i, i + 1, i + 2, b[i + 2].x, b[i + 2].y, 0, .985), uarmR: i => { const [X, Y] = r.at(B.pelvis, b[i + 2].x, b[i + 2].y); r.reach(i, i + 1, i + 2, X, Y, r.ang(B.pelvis)); } });
    },
    draw(p, t) { const r = R.emma; drawRig(r, 'fire', 1); if (p.fire > .3) for (let i = 0; i < 16; i++) { const s = (i * .618) % 1, u = (t * (.35 + .25 * s) + s * 9) % 1; sprite(r, i % 2 ? 'ember0' : 'ember1', 230 + 370 * ((i * .377) % 1) + 18 * sin(t * 2.4 + i), 420 - 330 * u - 60 * s, .4 * sin(t * 3 + i * 2), .26 + .2 * s, ease((p.fire - .3) / .6) * sin(u * PI)); } drawRig(r, 'fire', 0); },
  },
};
R.emma.flow = function (q, i, x, y, X, Y) { const t = this.time, r = q.r[i], a = 13 * r * r + 5 * r; return [X + a * sin(y * .022 + t * 4.2) + .4 * a * sin(y * .05 + x * .02 + t * 7.3), Y + .7 * a * sin(x * .02 + y * .012 + t * 5)]; };

/* ---------- drawing ---------- */
const cv = $('gl'), ov = $('over'), GLO = { premultipliedAlpha: true, antialias: true, alpha: true, preserveDrawingBuffer: true }, gl2 = cv.getContext('webgl2', GLO), gl = gl2 || cv.getContext('webgl', GLO), o2 = ov.getContext('2d');
const sh = (t, s) => { const q = gl.createShader(t); gl.shaderSource(q, s); gl.compileShader(q); if (!gl.getShaderParameter(q, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(q)); return q; }, pr = gl.createProgram();
gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 p,u;attribute float e;varying vec2 v;varying float w;uniform vec4 c;void main(){v=u;w=e;gl_Position=vec4(p*c.xy+c.zw,0,1);}'));
gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, 'precision mediump float;varying vec2 v;varying float w;uniform sampler2D s;uniform float a;void main(){gl_FragColor=texture2D(s,v)*a*clamp(w*4.,0.,1.);}')); gl.linkProgram(pr); gl.useProgram(pr);
const aP = gl.getAttribLocation(pr, 'p'), aU = gl.getAttribLocation(pr, 'u'), aE = gl.getAttribLocation(pr, 'e'), uC = gl.getUniformLocation(pr, 'c'), uA = gl.getUniformLocation(pr, 'a'); for (const q of [aP, aU, aE]) gl.enableVertexAttribArray(q); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
let ready = 0, total = 0;
for (const r of Object.values(R)) for (const q of r.parts) {
  total++; const [x, y, w, h] = q.box, uv = new Float32Array(q.v.length * 2); q.v.forEach((v, i) => { uv[i * 2] = (v[0] - x) / w; uv[i * 2 + 1] = (v[1] - y) / h; });
  q.bu = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, q.bu); gl.bufferData(gl.ARRAY_BUFFER, uv, gl.STATIC_DRAW); q.bp = gl.createBuffer(); q.be = gl.createBuffer(); q.bi = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, q.bi); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(q.t), gl.STATIC_DRAW);
  const im = new Image(); im.onload = () => { q.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, q.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); if (gl2) gl.generateMipmap(gl.TEXTURE_2D); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl2 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); ready++; }; im.src = q.img;
}
function mesh(q, out, val, alpha) {
  if (!q.tex) return; gl.uniform1f(uA, alpha); gl.bindTexture(gl.TEXTURE_2D, q.tex); gl.bindBuffer(gl.ARRAY_BUFFER, q.bu); gl.vertexAttribPointer(aU, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, q.be); gl.bufferData(gl.ARRAY_BUFFER, val, gl.DYNAMIC_DRAW); gl.vertexAttribPointer(aE, 1, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, q.bp); gl.bufferData(gl.ARRAY_BUFFER, out, gl.DYNAMIC_DRAW); gl.vertexAttribPointer(aP, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, q.bi); gl.drawElements(gl.TRIANGLES, q.t.length, gl.UNSIGNED_SHORT, 0);
}
function drawRig(r, fx, want) { for (const q of r.parts) if (!q.sprite && !q.hide && (!fx || (q.fx === fx) == want)) mesh(q, q.out, q.val, q.alpha ?? 1); }
function sprite(r, name, x, y, a, s, alpha) { const q = r.parts.find(q => q.name === name), [bx, by, w, h] = q.box, cx = bx + w / 2, cy = by + h / 2, o = new Float32Array(q.v.length * 2), c = cos(a) * s, n = sin(a) * s; q.v.forEach((v, i) => { const X = v[0] - cx, Y = v[1] - cy; o[i * 2] = x + X * c - Y * n; o[i * 2 + 1] = y + X * n + Y * c; }); mesh(q, o, q.val, alpha); }

/* ---------- stage ---------- */
const ORDER = ['emma', 'jacob', 'golan', 'peregrine'], STAR = Object.fromEntries(ORDER.map(k => [k, Object.keys(CAST[k].moves)[0]])), ALL = [0, 0, 2840, 1440];
const BOX = { emma: [295, 420, 635, 1343], jacob: [526, 334, 992, 1310], peregrine: [875, 387, 1263, 1165], golan: [1150, 187, 1962, 1171] };   // the drawing itself: left, top, right, ground
const WIDE = { emma: { x: 225, y: 1400, s: 1 }, jacob: { x: 635, y: 1400, s: 1 }, peregrine: { x: 1165, y: 1400, s: 1.15 }, golan: { x: 1670, y: 1400, s: 1.32 } };
const TALL = { emma: { x: 170, y: 1360, s: 1 }, jacob: { x: 545, y: 1360, s: 1 }, peregrine: { x: 1036, y: 1360, s: 1.15 }, golan: { x: 214, y: 2710, s: 1.32 } };
let at = WIDE;
let S = 1, DX = 0, DY = 0, who = 'all', showBones = false, clock = 0, paused = false; const V = [...ALL];
const act = Object.fromEntries(ORDER.map((k, i) => [k, { cur: 'Idle', T: i * 1.3, from: null, mix: 1, last: { ...CAST[k].rest } }])), shown = () => who === 'all' ? ORDER : [who];
function size() { const r = $('stage').getBoundingClientRect(), d = min(devicePixelRatio || 1, 2); for (const c of [cv, ov]) { c.width = max(1, r.width * d); c.height = max(1, r.height * d); } }
function camera(k) { const v = who === 'all' ? ALL : CAST[who].view; for (let i = 0; i < 4; i++) V[i] += (v[i] - V[i]) * k; S = min(cv.width / (V[2] - V[0]), cv.height / (V[3] - V[1])); DX = cv.width / 2 - (V[0] + V[2]) / 2 * S; DY = cv.height / 2 - (V[1] + V[3]) / 2 * S; }
function play(k, n) { const a = act[k]; if (!CAST[k].moves[n]) return; const w = (a.last.wrot || 0) % TAU; a.from = { ...a.last }; if ('wrot' in a.from) a.from.wrot = w > PI ? w - TAU : w; a.mix = 0; a.cur = n; a.T = 0; ui(); }
function step(dt) {
  clock += dt;
  for (const k of ORDER) { const a = act[k], C = CAST[k]; a.T += dt; const m = C.moves[a.cur]; if (m.len && a.T >= m.len) play(k, 'Idle'); const q = { ...C.rest, ...C.moves[a.cur].f(a.T + (a.cur === 'Idle' ? 0 : 0)) }; a.mix = min(1, a.mix + dt / .32); if (a.from && a.mix < 1) { const e = ease(a.mix); for (const z in q) q[z] = lerp(a.from[z], q[z], e); } a.last = q; if (who === 'all' || who === k) C.pose(q, dt, clock); }
}
function draw() {
  gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform4f(uC, 2 * S / cv.width, -2 * S / cv.height, 2 * DX / cv.width - 1, 1 - 2 * DY / cv.height);
  for (const k of shown()) { const C = CAST[k], p = act[k].last, q = at[k], b = BOX[k], z = S * q.s; gl.uniform4f(uC, 2 * z / cv.width, -2 * z / cv.height, 2 * (DX + S * (q.x - b[0] * q.s)) / cv.width - 1, 1 - 2 * (DY + S * (q.y - b[3] * q.s)) / cv.height); C.place ? C.place(p, clock) : R[k].skin(); C.draw ? C.draw(p, clock) : drawRig(R[k]); }
  o2.clearRect(0, 0, ov.width, ov.height); if (!showBones) return;
  for (const k of shown()) for (const r of k === 'peregrine' ? [act[k].last.tw > .5 ? R.bird : R.peregrine] : [R[k]]) { const [s, ox, oy] = r.place, J = i => { const [x, y] = r.at(i, r.bones[i].x, r.bones[i].y); return [(x * s + ox) * S + DX, (y * s + oy) * S + DY]; };
    r.bones.forEach((b, i) => { if (b.p < 0 || /^(up|lo)\d/.test(b.n) || (b.n[0] === 'f' && k === 'emma' && !/^(foot|farm)/.test(b.n) && act.emma.last.fire < .2) || (/^(beam|shard)$/.test(b.n) && act.jacob.last.beam < .1)) return; const [x, y] = J(i), [X, Y] = J(b.p), l = hypot(x - X, y - Y) || 1, nx = -(y - Y) / l * 5 * S, ny = (x - X) / l * 5 * S, mx = X + (x - X) * .15, my = Y + (y - Y) * .15; o2.fillStyle = 'rgba(240,120,50,.55)'; o2.strokeStyle = '#fff'; o2.lineWidth = 1.2; if (r.bones[b.p].n !== 'root') { o2.beginPath(); o2.moveTo(X, Y); o2.lineTo(mx + nx, my + ny); o2.lineTo(x, y); o2.lineTo(mx - nx, my - ny); o2.closePath(); o2.fill(); o2.stroke(); } o2.fillStyle = '#d0632d'; o2.beginPath(); o2.arc(x, y, 4 * S, 0, TAU); o2.fill(); o2.stroke(); }); }
}
/* ---------- on the page: no tabs, each character is a button ---------- */
function ui() { }
const stage = $('stage'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, turn = ['emma', 'jacob', 'peregrine', 'golan'];
const pc = (v, a, b) => (100 * (v - a) / (b - a)).toFixed(2) + '%';
let wait = 1.2, next = 0, seen = false, shownYet = false, prev = 0, acc = 0;
for (const k of turn) {
  const b = document.createElement('button'); b.type = 'button'; b.dataset.k = k; b.setAttribute('aria-label', CAST[k].title + ': ' + STAR[k].toLowerCase());
  b.onclick = () => { play(k, STAR[k]); wait = CAST[k].moves[STAR[k]].len + 3; next = turn.indexOf(k) + 1; }; stage.append(b);
}
function arrange() {                                    // one row on a wide screen, two on a phone
  const tall = stage.clientHeight > stage.clientWidth; at = tall ? TALL : WIDE; ALL.splice(0, 4, 0, 0, tall ? 1500 : 2840, tall ? 2752 : 1440);
  for (const b of stage.querySelectorAll('button')) { const k = b.dataset.k, q = at[k], [x0, y0, x1, y1] = BOX[k]; b.style.cssText = `left:${pc(q.x, 0, ALL[2])};top:${pc(q.y - (y1 - y0) * q.s, 0, ALL[3])};width:${pc((x1 - x0) * q.s, 0, ALL[2])};height:${pc((y1 - y0) * q.s, 0, ALL[3])}`; }
  size(); camera(1);
}
arrange(); for (let i = 0; i < 240; i++) step(1 / 120);
new ResizeObserver(() => { arrange(); if (ready === total) draw(); }).observe(stage);
new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; }, { threshold: .15 }).observe(stage);
requestAnimationFrame(function loop(now) {
  requestAnimationFrame(loop); const d = min(.05, (now - prev) / 1000 || 0); prev = now; if (ready !== total) return;
  if (!shownYet) { shownYet = true; draw(); stage.classList.add('ready'); }
  if (!seen || (calm && ORDER.every(k => act[k].cur === 'Idle' && act[k].mix >= 1))) return;
  if (!calm && (wait -= d) < 0) { const k = turn[next++ % 4]; play(k, STAR[k]); wait = CAST[k].moves[STAR[k]].len + 1.5; }   // they take turns
  acc += d; while (acc >= 1 / 120) { step(1 / 120); acc -= 1 / 120; } draw();
});
window.characters = { act, play, STAR, ALL };
})();
