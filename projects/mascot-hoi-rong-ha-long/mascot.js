const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
// drawing to colour: opens by itself once, then follows the hand
for (const box of document.querySelectorAll('.compare')) {
  const range = box.querySelector('input'); let run;
  const set = v => box.style.setProperty('--p', v);
  range.addEventListener('input', () => { cancelAnimationFrame(run); run = -1; set(range.value); });
  new IntersectionObserver(([e], io) => {
    if (!e.isIntersecting) return; io.disconnect(); if (run === -1) return;
    if (calm) { range.value = 50; return set(50); }
    let t0; const step = t => { t0 ??= t; const k = Math.min(1, (t - t0) / 1500), v = 100 - 55 * (k < .5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2); range.value = v; set(v); if (k < 1) run = requestAnimationFrame(step); };
    run = requestAnimationFrame(step);
  }, { threshold: .55 }).observe(box);
}
// two versions of the festival name
for (const s of document.querySelectorAll('.swap')) {
  const pics = s.querySelectorAll('img'), keys = s.querySelectorAll('button');
  keys.forEach((k, i) => k.onclick = () => { pics.forEach((p, j) => p.classList.toggle('on', i === j)); keys.forEach((q, j) => q.setAttribute('aria-pressed', i === j)); });
}
// turn the grey models
for (const t of document.querySelectorAll('.turnable')) { const pics = t.querySelectorAll('img'); t.querySelector('input').addEventListener('input', e => pics.forEach((p, i) => p.classList.toggle('on', i === +e.target.value))); }
// tube dancers: the picture is drawn in thin slices, and each slice leans a little more than the one below
{
  const box = document.querySelector('.tubes'); let on = false, gust = 0, last = 0, clock = 0;
  const all = [...box.querySelectorAll('canvas')].map((c, i) => { const o = { c, x: c.getContext('2d'), i, img: new Image() }; o.img.onload = () => { const w = o.img.naturalWidth, h = o.img.naturalHeight; o.pad = Math.round(h * .1); o.k = 900 / h; c.width = Math.round((w + 2 * o.pad) * o.k); c.height = 900; draw(o); }; o.img.src = c.dataset.src; return o; });
  function draw(o) {
    if (!o.pad) return; const { c, x, img, i, pad, k } = o, w = img.naturalWidth, h = img.naturalHeight, n = 6;
    x.clearRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high';
    for (let y = 0; y < h; y += n) { const up = 1 - y / h, lean = calm ? 0 : pad * (.5 + .45 * gust) * up ** 1.4 * Math.sin(clock * 1.7 + i * 1.3 - up * 3.2); x.drawImage(img, 0, y, w, Math.min(n, h - y), (pad + lean) * k, y * k, w * k, n * k + .7); }
  }
  const step = t => { if (!on) return; const d = Math.min(.05, (t - last) / 1000 || 0); last = t; gust *= .985; clock += d * (1 + 1.4 * gust); all.forEach(draw); requestAnimationFrame(step); };
  box.addEventListener('pointermove', () => gust = Math.min(1, gust + .06));
  if (!calm) new IntersectionObserver(([e]) => { const was = on; on = e.isIntersecting; if (on && !was) { last = 0; requestAnimationFrame(step); } }).observe(box);
}
