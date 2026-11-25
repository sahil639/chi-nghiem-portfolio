// Helpers for animating between nested state objects (presets).
import * as THREE from 'three';

const ca = new THREE.Color();
const cb = new THREE.Color();

const isColor = (v) => typeof v === 'string' && v[0] === '#';

// Returns a copy of `shape`'s keys read from `src` (so we know where to tween from).
export function pick(src, shape) {
  const out = {};
  for (const k in shape) {
    if (k === 'label') continue;
    out[k] = typeof shape[k] === 'object' ? pick(src[k], shape[k]) : src[k];
  }
  return out;
}

// Writes lerp(from, to, k) into target. Colours blend in RGB, numbers linearly,
// anything else (strings, booleans) switches immediately.
export function lerpInto(target, from, to, k) {
  for (const key in to) {
    if (key === 'label') continue;
    const a = from[key], b = to[key];
    if (typeof b === 'object') lerpInto(target[key], a, b, k);
    else if (typeof b === 'number') target[key] = a + (b - a) * k;
    else if (isColor(b) && isColor(a)) target[key] = '#' + ca.set(a).lerp(cb.set(b), k).getHexString();
    else target[key] = b;
  }
}

export const clone = (o) => JSON.parse(JSON.stringify(o));
