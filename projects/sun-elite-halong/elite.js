// one shape, several versions
for (const s of document.querySelectorAll('.swap')) {
  const pics = s.querySelectorAll('img'), keys = s.querySelectorAll('button');
  keys.forEach((k, i) => k.onclick = () => { pics.forEach((p, j) => p.classList.toggle('on', i === j)); keys.forEach((q, j) => q.setAttribute('aria-pressed', i === j)); });
}
