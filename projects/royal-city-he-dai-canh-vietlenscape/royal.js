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
// other colours of the same picture
for (const s of document.querySelectorAll('.swap')) {
  const pics = s.querySelectorAll('img'), keys = s.querySelectorAll('button');
  keys.forEach((k, i) => k.onclick = () => { pics.forEach((p, j) => p.classList.toggle('on', i === j)); keys.forEach((q, j) => q.setAttribute('aria-pressed', i === j)); });
}
// places in the mall
for (const b of document.querySelectorAll('.spot')) b.onclick = () => b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true');
