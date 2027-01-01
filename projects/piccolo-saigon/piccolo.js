const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const seen = (el, run, threshold) => new IntersectionObserver(([e], io) => { if (e.isIntersecting) { io.disconnect(); run(); } }, { threshold }).observe(el);
// the o becomes a glass
{
  const box = document.querySelector('.toast'); let t;
  const play = () => { clearTimeout(t); box.classList.remove('on'); t = setTimeout(() => box.classList.add('on'), calm ? 0 : 900); };
  box.querySelector('.again').onclick = play; seen(box, play, .5);
}
// icons: each one moves once when it is first seen, then on hover or press
document.querySelectorAll('.ic').forEach((b, i) => {
  let t; const go = () => { if (calm || b.classList.contains('go')) return; b.classList.add('go'); clearTimeout(t); t = setTimeout(() => b.classList.remove('go'), 1600); };
  b.onclick = go; b.onpointerenter = go; seen(b, () => setTimeout(go, 250 * (i % 3)), .6);
});
// stickers
{
  const table = document.querySelector('.table'), small = innerWidth <= 820; let top = 2;
  for (const s of table.querySelectorAll('.st')) {
    let from; const [X, Y] = small ? ['--mx', '--my'] : ['--x', '--y'], at = k => +s.style.getPropertyValue(k);
    s.addEventListener('pointerdown', e => { s.setPointerCapture(e.pointerId); const b = table.getBoundingClientRect(); from = [e.clientX - b.width * at(X) / 100, e.clientY - b.height * at(Y) / 100]; s.style.zIndex = ++top; s.classList.add('held'); e.preventDefault(); });
    s.addEventListener('pointermove', e => { if (!from) return; const b = table.getBoundingClientRect(), lim = v => Math.max(4, Math.min(96, v * 100)); s.style.setProperty(X, lim((e.clientX - from[0]) / b.width)); s.style.setProperty(Y, lim((e.clientY - from[1]) / b.height)); });
    for (const t of ['pointerup', 'pointercancel']) s.addEventListener(t, () => { from = null; s.classList.remove('held'); });
  }
}
