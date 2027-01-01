const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
// sketch to finished picture: opens by itself once, then follows the hand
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
// calendar pages
{
  const pages = [...document.querySelectorAll('.leaves img')], names = ['Cover', 'May', 'July', 'September'], turn = document.querySelector('.turn'), [back, next] = turn.querySelectorAll('button'); let at = 0;
  const go = n => { at = Math.max(0, Math.min(pages.length - 1, n)); pages.forEach((p, i) => p.classList.toggle('up', i < at)); turn.querySelector('span').textContent = names[at]; back.disabled = !at; next.disabled = at === pages.length - 1; };
  back.onclick = () => go(at - 1); next.onclick = () => go(at + 1); document.querySelector('.leaves').onclick = () => go(at === pages.length - 1 ? 0 : at + 1); go(0);
}
// stickers
{
  const table = document.querySelector('.table'); let top = 2;
  if (innerWidth <= 820) table.querySelectorAll('.st').forEach((s, i) => { s.style.setProperty('--x', 14 + 24 * (i % 4)); s.style.setProperty('--y', i < 4 ? 69 : 88); });   // phone: sheet on top, loose stickers below
  for (const s of table.querySelectorAll('.st')) {
    let from;
    s.addEventListener('pointerdown', e => { s.setPointerCapture(e.pointerId); const b = table.getBoundingClientRect(); from = [e.clientX - b.width * s.style.getPropertyValue('--x') / 100, e.clientY - b.height * s.style.getPropertyValue('--y') / 100]; s.style.zIndex = ++top; s.classList.add('held'); e.preventDefault(); });
    s.addEventListener('pointermove', e => { if (!from) return; const b = table.getBoundingClientRect(), lim = v => Math.max(4, Math.min(96, v * 100)); s.style.setProperty('--x', lim((e.clientX - from[0]) / b.width)); s.style.setProperty('--y', lim((e.clientY - from[1]) / b.height)); });
    for (const t of ['pointerup', 'pointercancel']) s.addEventListener(t, () => { from = null; s.classList.remove('held'); });
  }
}
// the skater on the last street
if (!calm) {
  const street = document.querySelector('.street'), skater = street.querySelector('.roll');
  const roll = () => { const b = street.getBoundingClientRect(), end = Math.max(1, b.height + document.querySelector('.site-footer').offsetHeight); skater.style.setProperty('--go', Math.max(0, Math.min(1, (innerHeight - b.top) / end)) * .72); };
  addEventListener('scroll', roll, { passive: true }); addEventListener('resize', roll); roll();
}
