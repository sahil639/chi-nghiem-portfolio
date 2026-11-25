// Every tweakable default for the viewer lives in this file.
// Tip: tune the scene with the on-page panel, press "Copy settings",
// then paste the JSON over DEFAULT_STATE / a preset below.

// Drop an exported .glb at this path to replace the procedural stand-in.
// If the file is missing the page builds the sculpture from code instead.
export const MODEL = {
  url: './assets/model.glb',
  scale: 1,
  position: [0, 0, 0],
};

export const DEFAULT_STATE = {
  camera: { fov: 38, autoRotate: false, autoRotateSpeed: 0.6 },
  env: {
    background: '#d8cdbf',
    floor: '#b5a999',
    floorRoughness: 0.3,
    toneMapping: 'ACES Filmic',
    exposure: 1.0,
    envIntensity: 0.55,
  },
  hemi: { sky: '#fff3e4', ground: '#7d6e60', intensity: 0.8 },
  key: {
    type: 'directional',
    color: '#ffe0b8',
    intensity: 3.2,
    x: 6, y: 9, z: 5,
    angle: 0.5, penumbra: 0.6,
    shadows: true,
  },
  fill: { color: '#c4d6ff', intensity: 0.7, x: -7, y: 4, z: -3 },
  glow: { color: '#46b4ff', intensity: 6, y: 0.6 },
  water: { deep: '#0c2f50', shallow: '#3aa6d2', caustics: 0.35, floorCaustics: 0.6, speed: 0.6 },
  mountains: {
    slices: 26,
    top: '#eaf3f8',
    bottom: '#1f7fb0',
    opacity: 0.13,
    stripes: 0.22,
    edges: true,
    edgeOpacity: 0.28,
    castShadow: false,
  },
  ribbons: { color: '#f3f1ec', roughness: 0.4, wireGlow: 0.35 },
  lattice: { pattern: 'perforated', color: '#f3f1ec', opacity: 1 },
  blade: { color: '#7c1316', roughness: 0.25, clearcoat: 1 },
  accents: { rim: '#4a1012', pearl: '#d8a64e', stone: '#6d6a66' },
  post: {
    bloom: true,
    bloomStrength: 0.22,
    bloomRadius: 0.4,
    bloomThreshold: 0.95,
    vignette: 0.35,
    grain: 0.03,
  },
};

// position / target in metres; the base is ~7.2 m across
export const CAMERA_PRESETS = {
  hero:   { label: 'Hero',      position: [6.2, 3.4, 8.6],  target: [0, 1.5, 0],     fov: 38 },
  eye:    { label: 'Eye level', position: [0.4, 1.65, 10.5], target: [0, 1.6, 0],   fov: 36 },
  plan:   { label: 'Plan',      position: [0, 13, 0.8],     target: [0, 0, 0],       fov: 38 },
  detail: { label: 'Detail',    position: [1.9, 2.1, 3.6],  target: [0.3, 1.2, 0.4], fov: 32 },
  side:   { label: 'Side',      position: [-9.5, 2.6, 2],   target: [0, 1.5, 0],     fov: 36 },
};

// Partial states: only the keys listed are animated.
export const LIGHT_PRESETS = {
  daylight: {
    label: 'Lobby daylight',
    env: { background: '#d8cdbf', floor: '#b5a999', exposure: 1.0, envIntensity: 0.55 },
    hemi: { sky: '#fff3e4', ground: '#7d6e60', intensity: 0.8 },
    key: { color: '#ffe0b8', intensity: 3.2, x: 6, y: 9, z: 5 },
    fill: { color: '#c4d6ff', intensity: 0.7 },
    glow: { color: '#46b4ff', intensity: 6 },
    water: { caustics: 0.35, floorCaustics: 0.6 },
    post: { bloomStrength: 0.22, bloomThreshold: 0.95, vignette: 0.35 },
  },
  studio: {
    label: 'Studio',
    env: { background: '#3b3b3d', floor: '#4a4a4d', exposure: 1.05, envIntensity: 0.8 },
    hemi: { sky: '#ffffff', ground: '#444444', intensity: 0.9 },
    key: { color: '#ffffff', intensity: 2.6, x: 4, y: 8, z: 7 },
    fill: { color: '#dfe8ff', intensity: 0.9 },
    glow: { color: '#5bc0ff', intensity: 4 },
    water: { caustics: 0.5, floorCaustics: 0.35 },
    post: { bloomStrength: 0.2, bloomThreshold: 0.95, vignette: 0.45 },
  },
  evening: {
    label: 'Evening glow',
    env: { background: '#0c1320', floor: '#1b2331', exposure: 1.15, envIntensity: 0.22 },
    hemi: { sky: '#3a4a6a', ground: '#0a0d14', intensity: 0.5 },
    key: { color: '#9fb8ff', intensity: 0.9, x: -3, y: 10, z: 6 },
    fill: { color: '#ff9d6b', intensity: 0.45 },
    glow: { color: '#35c8ff', intensity: 28 },
    water: { caustics: 1.3, floorCaustics: 1.5 },
    post: { bloomStrength: 0.9, bloomThreshold: 0.6, vignette: 0.55 },
  },
};

// Material colourways taken from the three concept renders.
export const FINISH_PRESETS = {
  lobby: {
    label: 'Red lacquer',
    mountains: { top: '#eaf3f8', bottom: '#1f7fb0' },
    ribbons: { color: '#f3f1ec' },
    lattice: { pattern: 'perforated', color: '#f3f1ec' },
    blade: { color: '#7c1316' },
    accents: { rim: '#4a1012', pearl: '#d8a64e', stone: '#6d6a66' },
    water: { deep: '#0c2f50', shallow: '#3aa6d2' },
  },
  ocean: {
    label: 'Jade & teal',
    mountains: { top: '#e8f0f6', bottom: '#3e6f96' },
    ribbons: { color: '#dfeaf2' },
    lattice: { pattern: 'hex', color: '#2bb3b1' },
    blade: { color: '#0f3b36' },
    accents: { rim: '#c9a45a', pearl: '#d8a64e', stone: '#5f5d5a' },
    water: { deep: '#2f6d8c', shallow: '#9fe0f2' },
  },
  model: {
    label: 'Model preview',
    mountains: { top: '#cfe3ef', bottom: '#2a6f9a' },
    ribbons: { color: '#d9d9d9' },
    lattice: { pattern: 'hex', color: '#48b8e0' },
    blade: { color: '#e6e6e6' },
    accents: { rim: '#2e7fae', pearl: '#111111', stone: '#3c3b3a' },
    water: { deep: '#1d6f9e', shallow: '#6fd0f0' },
  },
};

export const TONE_MAPPINGS = ['ACES Filmic', 'AgX', 'Neutral', 'None'];
