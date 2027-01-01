const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
for (const b of document.querySelectorAll('.bar')) b.onclick = () => b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true');

// Every panel is a piece of the real print sheet: where it sits (0 to 1), which edge it hangs on, how far it folds and when.
const P = (r, edge, turn, from, to, shade = 1, kids = []) => ({ r, edge, turn, from, to, shade, kids });
const SHEETS = {
  box: { w: 274, h: 287.5, pack: [85.5, 154, 51], root: P([.5, .2323, .8125, .7677], '', 0, 0, 1, 1, [
    P([.8125, .2323, 1, .7677], 'right', 90, .22, .5, .78),
    P([.3125, .2323, .5, .7677], 'left', 90, 0, .34, .78, [P([0, .2323, .3125, .7677], 'left', 90, .1, .44, .9)]),
    P([.5, .7677, .8125, .9461], 'bottom', 90, .46, .72, .6, [P([.4369, .7677, .5, .9461], 'left', 93, .4, .5), P([.5, .9461, .8125, 1], 'bottom', 93, .4, .5)]),
    P([.5, .0539, .8125, .2323], 'top', 90, .74, 1, 1.25, [P([.4369, .0539, .5, .2323], 'left', 93, .6, .74), P([.5, 0, .8125, .0539], 'top', 93, .6, .74)]) ]) },
  bag: { w: 500, h: 217, pack: [171, 103, 68.4], root: null },
};
{ // the bag is a strip: front, side, back, side, glue edge; each has a hem on top and a flap below
  const x = [0, .3419, .4787, .8205, .9573, 1], a = .2638, b = .7362;
  const make = i => P([x[i], a, x[i + 1], b], i ? 'right' : '', i === 4 ? 93 : 90, .2 + i * .07, .52 + i * .07, [1, .8, .9, .8, .8][i], i === 4 ? [] : [
    P([x[i], 0, x[i + 1], a], 'top', 178, 0, .24, .6), P([x[i], b, x[i + 1], 1], 'bottom', i % 2 ? 92 : 90, i % 2 ? .76 : .84, i % 2 ? .9 : 1, .6), make(i + 1)]);
  SHEETS.bag.root = make(0);
}
const ease = k => k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2, mix = (a, b, k) => a + (b - a) * k, lim = (v, a, b) => Math.max(a, Math.min(b, v));

for (const stage of document.querySelectorAll('.stage')) {
  const kind = stage.dataset.kind, S = SHEETS[kind], U = kind === 'box' ? 4.4 : 3.4, W = S.w * U, H = S.h * U, all = [];   // drawn large, then scaled down, so it stays sharp when folded
  const box = stage.closest('.foldable'), dial = box.querySelector('input'), world = document.createElement('div'); world.className = 'world'; stage.append(world);
  const build = (p, parent, up) => {
    const el = document.createElement('div'), [x0, y0, x1, y1] = p.r, w = (x1 - x0) * W, h = (y1 - y0) * H; el.className = 'panel';
    Object.assign(el.style, { width: w + 1 + 'px', height: h + 1 + 'px', left: (x0 - (up ? up.r[0] : 0)) * W + 'px', top: (y0 - (up ? up.r[1] : 0)) * H + 'px', transformOrigin: { '': '0 0', right: '0 50%', left: '100% 50%', top: '50% 100%', bottom: '50% 0' }[p.edge] });
    for (const c of ['out', 'in']) { const f = document.createElement('i'); f.className = c; f.style.backgroundSize = `${W}px ${H}px`; f.style.backgroundPosition = `${-x0 * W}px ${-y0 * H}px`; if (c === 'in') { f.style.backgroundPosition = ''; f.style.maskSize = `${W}px ${H}px`; f.style.maskRepeat = 'no-repeat'; f.style.maskPosition = `${-x0 * W}px ${-y0 * H}px`; f.style.transform = 'rotateY(180deg) scaleX(-1)'; f.style.background = '#efe6d2'; } el.append(f); }
    parent.append(el); all.push({ ...p, el }); p.kids.forEach(k => build(k, el, p));
  };
  build(S.root, world, null);
  let t = 0, yaw = 0, pitch = 0, run, wanted = true;
  const skin = s => { for (const { el } of all) { el.children[0].style.backgroundImage = `url(img/${kind}_${s}.webp)`; el.children[1].style.maskImage = `url(img/${kind}_dark.webp)`; } };
  const draw = () => {
    for (const p of all) {
      const k = ease(lim((t - p.from) / (p.to - p.from), 0, 1)), a = p.turn * k;
      p.el.style.transform = { '': 'none', right: `rotateY(${a}deg)`, left: `rotateY(${-a}deg)`, top: `rotateX(${a}deg)`, bottom: `rotateX(${-a}deg)` }[p.edge];
      p.el.children[0].style.filter = `brightness(${mix(1, p.shade, k)})`; p.el.children[1].style.filter = `brightness(${mix(1, .56, k)})`;
    }
    const k = ease(t), r = S.root.r, [pw, ph, pd] = S.pack, sw = stage.clientWidth, sh = stage.clientHeight;
    const flat = Math.min(sw * .9 / W, sh * .9 / H), full = Math.min(sw * .62 / ((pw + pd * .6) * U), sh * .74 / ((ph + pd * .5) * U), 1.05);
    const cx = mix(W / 2, (r[0] + r[2]) / 2 * W, k), cy = mix(H / 2, (r[1] + r[3]) / 2 * H, k);
    world.style.transform = `scale(${mix(flat, full, k)}) rotateX(${mix(0, -20, k) + pitch}deg) rotateY(${mix(0, kind === 'box' ? 32 : -32, k) + yaw}deg) translate3d(${-cx}px,${-cy}px,${pd * U / 2 * k}px)`;
  };
  skin('dark'); draw(); new ResizeObserver(draw).observe(stage);
  dial.oninput = () => { cancelAnimationFrame(run); wanted = false; t = dial.value / 1000; draw(); };
  new IntersectionObserver(([e], io) => {                     // folds by itself the first time it is seen
    if (!e.isIntersecting) return; io.disconnect(); if (!wanted) return; if (calm) { t = 1; dial.value = 1000; return draw(); }
    let t0; const step = n => { t0 ??= n; t = lim((n - t0 - 500) / 4200, 0, 1); dial.value = t * 1000; draw(); if (t < 1) run = requestAnimationFrame(step); }; run = requestAnimationFrame(step);
  }, { threshold: .6 }).observe(stage);
  let from; stage.addEventListener('pointerdown', e => { from = [e.clientX, e.clientY, yaw, pitch]; stage.setPointerCapture(e.pointerId); stage.classList.add('held'); });
  stage.addEventListener('pointermove', e => { if (!from) return; yaw = from[2] + (e.clientX - from[0]) * .45; if (e.pointerType === 'mouse') pitch = lim(from[3] - (e.clientY - from[1]) * .3, -50, 60); draw(); });
  for (const n of ['pointerup', 'pointercancel']) stage.addEventListener(n, () => { from = null; stage.classList.remove('held'); });
  box.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { skin(b.dataset.s); box.querySelectorAll('[data-s]').forEach(o => o.setAttribute('aria-pressed', o === b)); });
}
