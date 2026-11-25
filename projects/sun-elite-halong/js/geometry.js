// Procedural geometry + canvas textures for the sculpture stand-in.
import * as THREE from 'three';
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js';

const perlin = new ImprovedNoise();

// ---------------------------------------------------------------------------
// Layered acrylic mountains
// ---------------------------------------------------------------------------

// Outline of one slice. `ridge` is a list of [x, y] control points running
// left→right along the skyline (first and last point sit on y = 0).
export function sliceShape(ridge, { fw = 1, fh = 1, seed = 0, jag = 0.2, hole = null, samples = 110 }) {
  const curve = new THREE.SplineCurve(ridge.map(([x, y]) => new THREE.Vector2(x * fw, y * fh)));
  const pts = curve.getSpacedPoints(samples);
  const last = pts.length - 1;

  const shape = new THREE.Shape();
  shape.moveTo(pts[0].x, 0);
  pts.forEach((p, i) => {
    if (i === 0 || i === last) return;
    // two octaves of noise give the chipped, hand-cut silhouette
    const n = perlin.noise(i * 0.22, seed, 0) * jag + perlin.noise(i * 1.3, seed, 3.1) * jag * 0.45;
    shape.lineTo(p.x, Math.max(0, p.y + n * (0.4 + p.y * 0.2)));
  });
  shape.lineTo(pts[last].x, 0);
  shape.closePath();

  if (hole) {
    const h = new THREE.Path();
    h.absellipse(hole.x * fw, hole.y * fh, hole.rx * fw, hole.ry * fh, 0, Math.PI * 2, true);
    shape.holes.push(h);
  }
  return shape;
}

// A stack of flat slices along Z, each a cross-section of an imagined solid:
// centre slices are tallest, front/back slices shrink.
export function layeredMountain({ ridge, hole, slices, depth, seed, lean = 0.15, material, lineMaterial }) {
  const group = new THREE.Group();
  for (let i = 0; i < slices; i++) {
    const s = slices === 1 ? 0 : (i / (slices - 1)) * 2 - 1; // -1 … 1
    const body = Math.sqrt(1 - s * s * 0.96);
    const fw = 0.7 + 0.3 * body;
    const fh = 0.28 + 0.72 * Math.pow(body, 0.8);
    const shape = sliceShape(ridge, { fw, fh, seed: seed + i * 0.37, hole: Math.abs(s) < 0.85 ? hole : null });

    const slice = new THREE.Group();
    slice.position.set(s * lean, 0, s * depth * 0.5);

    const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape, 6), material);
    mesh.renderOrder = 1;
    slice.add(mesh);

    const outline = new THREE.LineLoop(
      new THREE.BufferGeometry().setFromPoints(shape.getPoints().map((p) => new THREE.Vector3(p.x, p.y, 0.001))),
      lineMaterial,
    );
    outline.renderOrder = 2;
    slice.add(outline);

    group.add(slice);
  }
  return group;
}

// ---------------------------------------------------------------------------
// Ribbons & wires
// ---------------------------------------------------------------------------

// A flat band swept along a curve. twist = 0 keeps the band upright (like the
// white "wave" walls in the renders); π/2 lays it flat.
export function ribbonGeometry(points, { width = 0.25, twist = 0, taper = 0.35, segments = 180 } = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
  const up = new THREE.Vector3(0, 1, 0);
  const P = new THREE.Vector3(), T = new THREE.Vector3(), N = new THREE.Vector3();
  const U = new THREE.Vector3(), W = new THREE.Vector3(), Nn = new THREE.Vector3();
  const pos = [], nor = [], uv = [], idx = [];
  const length = curve.getLength();

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    curve.getPointAt(t, P);
    curve.getTangentAt(t, T);
    N.crossVectors(T, up);
    if (N.lengthSq() < 1e-6) N.set(1, 0, 0);
    N.normalize();
    U.crossVectors(N, T).normalize();
    const a = typeof twist === 'function' ? twist(t) : twist;
    W.copy(U).multiplyScalar(Math.cos(a)).addScaledVector(N, Math.sin(a));
    Nn.crossVectors(T, W).normalize();

    const half = (width / 2) * Math.pow(Math.sin(Math.PI * t), taper);
    pos.push(P.x + W.x * half, P.y + W.y * half, P.z + W.z * half);
    pos.push(P.x - W.x * half, P.y - W.y * half, P.z - W.z * half);
    nor.push(Nn.x, Nn.y, Nn.z, Nn.x, Nn.y, Nn.z);
    // u in "widths" so tiled textures keep square cells
    uv.push((t * length) / width, 1, (t * length) / width, 0);

    if (i < segments) {
      const k = i * 2;
      idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

export function wireGeometry(points, radius = 0.012) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
  return new THREE.TubeGeometry(curve, 220, radius, 6, false);
}

// ---------------------------------------------------------------------------
// Stone, blade, base
// ---------------------------------------------------------------------------

export function stoneGeometry(radius = 0.6) {
  const g = new THREE.IcosahedronGeometry(radius, 6);
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = perlin.noise(v.x * 2.2, v.y * 2.2, v.z * 2.2) * 0.07 + perlin.noise(v.x * 7, v.y * 7, v.z * 7) * 0.012;
    v.multiplyScalar(1 + n);
    if (v.y < -radius * 0.55) v.y = -radius * 0.55 + (v.y + radius * 0.55) * 0.15; // flat bottom
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

// Crescent / hull shape extruded into a lacquered blade.
export function bladeGeometry({ length = 2.4, bend = 0.26, thickness = 0.2, depth = 0.14 } = {}) {
  const n = 64;
  const top = [], bottom = [];
  for (let i = 0; i <= n; i++) {
    const u = (i / n) * 2 - 1;
    const x = (u * length) / 2;
    const c = bend * u * u;
    const h = thickness * Math.pow(Math.max(0, 1 - u * u), 0.7);
    top.push(new THREE.Vector2(x, c + h * 0.3));
    bottom.push(new THREE.Vector2(x, c - h * 0.7));
  }
  const shape = new THREE.Shape(bottom.concat(top.reverse().slice(1, -1)));
  const g = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: depth * 0.5,
    bevelSize: 0.025,
    bevelSegments: 6,
    curveSegments: 12,
  });
  g.center();
  g.computeVertexNormals();
  return g;
}

// ---------------------------------------------------------------------------
// Canvas textures
// ---------------------------------------------------------------------------

function canvas(size) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  return [c, c.getContext('2d')];
}

function finish(c, repeat = true) {
  const t = new THREE.CanvasTexture(c);
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

// White = solid, black = cut away (used as alphaMap).
export function latticeTextures() {
  // perforated sheet: staggered round holes
  const [pc, p] = canvas(256);
  p.fillStyle = '#fff';
  p.fillRect(0, 0, 256, 256);
  p.fillStyle = '#000';
  const step = 256 / 4;
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 5; col++) {
      const x = col * step + (row % 2 ? step / 2 : 0);
      const y = row * step;
      p.beginPath();
      p.arc(x % 256, y % 256, step * 0.3, 0, Math.PI * 2);
      p.fill();
    }
  }

  // hex net: thin struts only
  const [hc, h] = canvas(256);
  h.fillStyle = '#000';
  h.fillRect(0, 0, 256, 256);
  h.strokeStyle = '#fff';
  h.lineWidth = 12;
  const r = 256 / 4 / Math.sqrt(3);
  const w = Math.sqrt(3) * r;
  for (let row = -1; row < 6; row++) {
    for (let col = -1; col < 6; col++) {
      const cx = col * w + (row % 2 ? w / 2 : 0);
      const cy = row * r * 1.5;
      h.beginPath();
      for (let k = 0; k <= 6; k++) {
        const a = Math.PI / 6 + (k * Math.PI) / 3;
        h.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      }
      h.stroke();
    }
  }

  return { perforated: finish(pc), hex: finish(hc) };
}

export function speckleTexture() {
  const [c, x] = canvas(512);
  x.fillStyle = '#8a8884';
  x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 9000; i++) {
    const l = 60 + Math.random() * 140;
    x.fillStyle = `rgba(${l},${l},${l - 4},${0.35 + Math.random() * 0.5})`;
    const s = Math.random() * 2.2 + 0.4;
    x.fillRect(Math.random() * 512, Math.random() * 512, s, s);
  }
  const t = finish(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
