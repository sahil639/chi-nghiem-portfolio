// Builds the stage (floor) and the procedural stand-in of the sculpture,
// or loads a real GLB when one exists at MODEL.url.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { layeredMountain, ribbonGeometry, wireGeometry, stoneGeometry, bladeGeometry } from './geometry.js';
import { mountainMaterial } from './materials.js';

// ---------------------------------------------------------------------------
// Layout: edit these numbers to reshape the sculpture (units are metres).
// ---------------------------------------------------------------------------
const BASE_RADIUS = 3.6;
const BASE_HEIGHT = 0.16;

const PEAKS = {
  main: {
    position: [-0.9, BASE_HEIGHT, -0.35],
    rotationY: 0.12,
    depth: 1.7,
    seed: 11,
    ridge: [
      [-1.75, 0], [-1.55, 0.45], [-1.3, 1.05], [-1.1, 1.65], [-0.98, 2.05], [-0.8, 1.9],
      [-0.6, 2.45], [-0.38, 3.3], [-0.16, 3.95], [0.0, 4.35], [0.14, 3.85], [0.32, 3.5],
      [0.52, 2.9], [0.78, 2.2], [1.02, 1.45], [1.3, 0.85], [1.55, 0.35], [1.75, 0],
    ],
  },
  arch: {
    position: [1.75, BASE_HEIGHT, 0.25],
    rotationY: -0.28,
    depth: 1.25,
    seed: 47,
    ridge: [
      [-1.3, 0], [-1.12, 0.6], [-0.92, 1.3], [-0.7, 1.85], [-0.46, 2.25], [-0.26, 1.98],
      [0.0, 1.72], [0.24, 1.88], [0.46, 1.55], [0.72, 1.02], [0.95, 0.9], [1.12, 0.48], [1.3, 0],
    ],
    hole: { x: 0.02, y: 0.72, rx: 0.34, ry: 0.42 },
  },
};

const STONE = { position: [0.2, BASE_HEIGHT + 0.5, 0.5], scale: [0.78, 0.92, 0.68] };
const BLADE = { position: [0.75, BASE_HEIGHT + 1.28, 0.5], rotation: [0.08, -0.25, 0.34], length: 2.4 };
const PEARL = { position: [-0.28, BASE_HEIGHT + 1.12, 0.55], radius: 0.16 };

const RIBBONS = [
  { width: 0.3, twist: 0.25, points: [[-3.3, 0.3, 0.9], [-3.0, 0.95, 0.6], [-2.5, 1.35, 0.9], [-1.9, 0.85, 1.6], [-1.0, 0.4, 2.3], [0.2, 0.3, 2.8], [1.2, 0.26, 3.0]] },
  { width: 0.22, twist: 0.1, points: [[-3.0, 0.25, 1.6], [-2.6, 0.62, 1.4], [-2.1, 0.75, 1.8], [-1.3, 0.4, 2.4], [-0.2, 0.26, 2.9]] },
  { width: 0.3, twist: -0.2, points: [[-2.8, 0.25, -0.8], [-2.95, 1.2, -0.3], [-2.45, 1.95, 0.2], [-1.8, 1.35, 0.75], [-1.5, 0.6, 1.0]] },
  { width: 0.26, twist: 0.2, points: [[1.0, 0.25, -1.4], [1.8, 1.4, -1.65], [2.7, 2.2, -1.1], [3.2, 1.6, -0.3], [3.3, 0.35, 0.4]] },
  { width: 0.24, twist: -0.3, points: [[1.4, 0.25, 2.2], [2.3, 0.65, 1.85], [2.9, 1.2, 1.0], [3.15, 0.85, 0.5], [2.95, 0.3, 1.1]] },
  { width: 0.2, twist: 0.35, points: [[0.4, 0.25, -1.8], [1.5, 0.95, -2.05], [2.4, 1.65, -1.8], [3.05, 1.1, -1.2]] },
];

const WIRES = [
  [[0.8, 1.6, -0.6], [1.8, 2.35, -0.9], [2.8, 2.1, -0.5], [3.2, 1.2, 0.2], [3.0, 0.2, 0.8]],
  [[1.2, 1.2, -0.3], [2.2, 1.85, -0.6], [3.0, 1.5, -0.1], [3.1, 0.5, 0.5]],
  [[-3.2, 0.2, 0.3], [-3.3, 0.85, 0.2], [-2.9, 1.45, 0.5], [-2.3, 1.05, 1.0], [-1.6, 0.3, 1.5]],
  [[-0.2, 0.2, 2.6], [0.9, 0.7, 2.3], [1.9, 1.3, 1.6], [2.6, 1.0, 1.3]],
];

// Perforated / lattice band arcing behind the main peak.
const LATTICE = {
  width: 0.6,
  twist: 0.85,
  points: [[-2.6, 0.35, 0.4], [-2.75, 1.6, -0.2], [-2.35, 2.8, -0.8], [-1.35, 3.25, -1.2], [0.0, 2.85, -1.35], [1.0, 2.05, -1.15]],
};

// ---------------------------------------------------------------------------

export function buildStage(scene, mats) {
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), mats.floor);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  return { floor };
}

// Tries the GLB; resolves to null if it isn't there.
export async function loadGlb(url, onProgress) {
  try {
    const head = await fetch(url, { method: 'HEAD' });
    if (!head.ok) return null;
  } catch {
    return null;
  }
  const gltf = await new GLTFLoader().loadAsync(url, (e) => {
    if (e.lengthComputable) onProgress?.(e.loaded / e.total);
  });
  gltf.scene.traverse((o) => {
    if (o.isMesh) o.castShadow = o.receiveShadow = true;
  });
  return gltf.scene;
}

const nextFrame = () => new Promise((r) => requestAnimationFrame(r));

// Builds the stand-in step by step so the loader can report progress.
export async function buildSculpture(scene, mats, uniforms, state, report = () => {}) {
  const root = new THREE.Group();
  root.name = 'sculpture';
  scene.add(root);
  const intro = []; // { obj, kind, delay } consumed by main.js

  // Base -------------------------------------------------------------------
  report(0.2, 'Pouring the water');
  await nextFrame();
  uniforms.uBaseRadius.value = BASE_RADIUS;
  const base = new THREE.Mesh(new THREE.CylinderGeometry(BASE_RADIUS, BASE_RADIUS + 0.02, BASE_HEIGHT, 160), mats.rim);
  base.position.y = BASE_HEIGHT / 2;
  base.castShadow = base.receiveShadow = true;
  root.add(base);

  const water = new THREE.Mesh(new THREE.CircleGeometry(BASE_RADIUS - 0.1, 160), mats.water);
  water.rotation.x = -Math.PI / 2;
  water.position.y = BASE_HEIGHT + 0.002;
  water.receiveShadow = true;
  root.add(water);

  // Mountains ----------------------------------------------------------------
  const peaks = new THREE.Group();
  root.add(peaks);
  const peakMaterials = {};

  function buildPeaks(slices) {
    peaks.children.slice().forEach((g) => {
      g.traverse((o) => o.geometry?.dispose());
      peaks.remove(g);
    });
    const built = [];
    for (const [name, def] of Object.entries(PEAKS)) {
      const height = Math.max(...def.ridge.map((p) => p[1]));
      peakMaterials[name] ??= mountainMaterial(uniforms, height);
      const g = layeredMountain({
        ridge: def.ridge,
        hole: def.hole,
        slices: Math.round(slices * (def.depth / PEAKS.main.depth)),
        depth: def.depth,
        seed: def.seed,
        material: peakMaterials[name],
        lineMaterial: mats.edge,
      });
      g.name = name;
      g.position.set(...def.position);
      g.rotation.y = def.rotationY;
      g.traverse((o) => {
        if (o.isMesh) o.castShadow = state.mountains.castShadow;
      });
      peaks.add(g);
      built.push(g);
    }
    return built;
  }

  report(0.35, 'Stacking acrylic layers');
  await nextFrame();
  const builtPeaks = buildPeaks(state.mountains.slices);
  builtPeaks.forEach((g, gi) =>
    g.children.forEach((slice, i) => intro.push({ obj: slice, kind: 'grow', delay: 250 + gi * 350 + i * 38 })),
  );

  // Stone, blade, pearl -------------------------------------------------------
  report(0.55, 'Placing the stone');
  await nextFrame();
  const stone = new THREE.Mesh(stoneGeometry(0.6), mats.stone);
  stone.position.set(...STONE.position);
  stone.scale.set(...STONE.scale);
  stone.castShadow = stone.receiveShadow = true;
  root.add(stone);

  const blade = new THREE.Mesh(bladeGeometry({ length: BLADE.length }), mats.blade);
  blade.position.set(...BLADE.position);
  blade.rotation.set(...BLADE.rotation);
  blade.castShadow = blade.receiveShadow = true;
  root.add(blade);

  const pearl = new THREE.Mesh(new THREE.SphereGeometry(PEARL.radius, 48, 32), mats.pearl);
  pearl.position.set(...PEARL.position);
  pearl.castShadow = true;
  root.add(pearl);

  intro.push({ obj: stone, kind: 'pop', delay: 900 });
  intro.push({ obj: blade, kind: 'pop', delay: 1200 });
  intro.push({ obj: pearl, kind: 'pop', delay: 1500 });

  // Ribbons, wires, lattice ---------------------------------------------------
  report(0.72, 'Bending the ribbons');
  await nextFrame();
  RIBBONS.forEach((r, i) => {
    const m = new THREE.Mesh(ribbonGeometry(r.points, r), mats.ribbon);
    m.castShadow = m.receiveShadow = true;
    root.add(m);
    intro.push({ obj: m, kind: 'draw', delay: 1100 + i * 140 });
  });
  WIRES.forEach((pts, i) => {
    const m = new THREE.Mesh(wireGeometry(pts), mats.wire);
    root.add(m);
    intro.push({ obj: m, kind: 'draw', delay: 1500 + i * 160 });
  });
  const lattice = new THREE.Mesh(ribbonGeometry(LATTICE.points, LATTICE), mats.lattice);
  lattice.castShadow = true;
  root.add(lattice);
  intro.push({ obj: lattice, kind: 'draw', delay: 700 });

  return {
    root,
    intro,
    rebuildPeaks: (slices) => buildPeaks(slices),
    setPeakShadows: (on) => peaks.traverse((o) => { if (o.isMesh) o.castShadow = on; }),
    peakMaterials,
  };
}
