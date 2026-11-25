// DOM bits around the canvas: loader overlay, preset chips, toast.

export function createLoader(el) {
  const bar = el.querySelector('[data-loader-bar]');
  const pct = el.querySelector('[data-loader-pct]');
  const label = el.querySelector('[data-loader-label]');
  const started = performance.now();

  return {
    set(p, text) {
      const v = Math.round(Math.min(1, p) * 100);
      bar.style.transform = `scaleX(${v / 100})`;
      pct.textContent = `${v}%`;
      if (text) label.textContent = text;
    },
    // Keeps the loader up for at least `min` ms so it never just flickers.
    async done(min = 1400) {
      const wait = Math.max(0, min - (performance.now() - started));
      await new Promise((r) => setTimeout(r, wait));
      el.classList.add('is-done');
      await new Promise((r) => setTimeout(r, 900));
      el.hidden = true;
    },
    fail(message) {
      el.classList.add('is-error');
      label.textContent = message;
    },
  };
}

// Builds a row of buttons from a presets object and tracks the active one.
export function presetRow(container, presets, onPick, activeKey) {
  const buttons = {};
  for (const [key, p] of Object.entries(presets)) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip';
    b.textContent = p.label;
    b.addEventListener('click', () => {
      setActive(key);
      onPick(key, p);
    });
    container.appendChild(b);
    buttons[key] = b;
  }
  function setActive(key) {
    for (const [k, b] of Object.entries(buttons)) b.classList.toggle('is-active', k === key);
  }
  setActive(activeKey);
  return { setActive };
}

export function createToast(el) {
  let timer;
  return (text) => {
    el.textContent = text;
    el.classList.add('is-visible');
    clearTimeout(timer);
    timer = setTimeout(() => el.classList.remove('is-visible'), 1800);
  };
}
