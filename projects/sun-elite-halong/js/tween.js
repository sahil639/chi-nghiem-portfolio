// Minimal tween engine driven by the render loop (see updateTweens in main.js).

export const ease = {
  linear: (t) => t,
  inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  outCubic: (t) => 1 - Math.pow(1 - t, 3),
  outBack: (t) => {
    const c1 = 1.70158, c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  },
};

const active = new Set();

export function tween({ duration = 1000, delay = 0, easing = ease.inOutCubic, onUpdate, onComplete }) {
  const t = {
    start: performance.now() + delay,
    duration, easing, onUpdate, onComplete,
    cancel() { active.delete(t); },
  };
  active.add(t);
  return t;
}

export function updateTweens(now) {
  for (const t of active) {
    if (now < t.start) continue;
    const p = Math.min(1, (now - t.start) / t.duration);
    t.onUpdate?.(t.easing(p), p);
    if (p >= 1) {
      active.delete(t);
      t.onComplete?.();
    }
  }
}
