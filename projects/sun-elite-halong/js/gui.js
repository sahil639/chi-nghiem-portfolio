// Tweak panel (lil-gui). Every control writes into `state`, then calls
// handlers.change() which re-applies the whole state to the scene.
import GUI from 'https://cdn.jsdelivr.net/npm/lil-gui@0.20.0/dist/lil-gui.esm.min.js';
import { TONE_MAPPINGS } from './config.js';

export function buildGui(host, state, handlers) {
  const gui = new GUI({ container: host, title: 'Scene controls', width: 290 });
  const change = () => handlers.change();

  const num = (f, obj, key, min, max, step, name) => f.add(obj, key, min, max, step).name(name ?? key).onChange(change);
  const col = (f, obj, key, name) => f.addColor(obj, key).name(name ?? key).onChange(change);
  const bool = (f, obj, key, name) => f.add(obj, key).name(name ?? key).onChange(change);

  // Camera
  const cam = gui.addFolder('Camera').close();
  num(cam, state.camera, 'fov', 18, 75, 0.5, 'Field of view');
  bool(cam, state.camera, 'autoRotate', 'Auto-rotate');
  num(cam, state.camera, 'autoRotateSpeed', 0, 4, 0.05, 'Rotate speed');
  cam.add(handlers, 'logCamera').name('Log camera as preset');

  // Lighting
  const light = gui.addFolder('Lighting').close();
  const key = light.addFolder('Key light');
  key.add(state.key, 'type', ['directional', 'spot', 'point']).name('Type').onChange(change);
  col(key, state.key, 'color', 'Color');
  num(key, state.key, 'intensity', 0, 10, 0.05, 'Intensity');
  num(key, state.key, 'x', -15, 15, 0.1, 'Position X');
  num(key, state.key, 'y', 0.5, 20, 0.1, 'Position Y');
  num(key, state.key, 'z', -15, 15, 0.1, 'Position Z');
  num(key, state.key, 'angle', 0.1, 1.2, 0.01, 'Spot angle');
  num(key, state.key, 'penumbra', 0, 1, 0.01, 'Spot softness');
  bool(key, state.key, 'shadows', 'Shadows');

  const fill = light.addFolder('Fill light').close();
  col(fill, state.fill, 'color', 'Color');
  num(fill, state.fill, 'intensity', 0, 5, 0.05, 'Intensity');
  num(fill, state.fill, 'x', -15, 15, 0.1, 'Position X');
  num(fill, state.fill, 'y', 0, 20, 0.1, 'Position Y');
  num(fill, state.fill, 'z', -15, 15, 0.1, 'Position Z');

  const amb = light.addFolder('Ambient').close();
  col(amb, state.hemi, 'sky', 'Sky');
  col(amb, state.hemi, 'ground', 'Ground');
  num(amb, state.hemi, 'intensity', 0, 4, 0.05, 'Intensity');

  const glow = light.addFolder('Water under-glow').close();
  col(glow, state.glow, 'color', 'Color');
  num(glow, state.glow, 'intensity', 0, 60, 0.5, 'Intensity');
  num(glow, state.glow, 'y', 0.2, 3, 0.05, 'Height');

  // Environment
  const env = gui.addFolder('Environment').close();
  col(env, state.env, 'background', 'Background');
  col(env, state.env, 'floor', 'Floor');
  num(env, state.env, 'floorRoughness', 0, 1, 0.01, 'Floor roughness');
  num(env, state.env, 'envIntensity', 0, 2, 0.01, 'Reflections');
  env.add(state.env, 'toneMapping', TONE_MAPPINGS).name('Tone mapping').onChange(change);
  num(env, state.env, 'exposure', 0.2, 2.5, 0.01, 'Exposure');

  // Materials
  const mat = gui.addFolder('Materials').close();
  const peaks = mat.addFolder('Acrylic peaks');
  col(peaks, state.mountains, 'top', 'Top colour');
  col(peaks, state.mountains, 'bottom', 'Bottom colour');
  num(peaks, state.mountains, 'opacity', 0.02, 0.8, 0.01, 'Layer opacity');
  num(peaks, state.mountains, 'stripes', 0, 1, 0.01, 'Engraved lines');
  bool(peaks, state.mountains, 'edges', 'Layer edges');
  num(peaks, state.mountains, 'edgeOpacity', 0, 1, 0.01, 'Edge opacity');
  peaks.add(state.mountains, 'slices', 4, 60, 1).name('Layer count').onFinishChange(() => handlers.rebuildPeaks());
  peaks.add(state.mountains, 'castShadow').name('Cast shadows').onChange(() => handlers.peakShadows());

  const water = mat.addFolder('Water').close();
  col(water, state.water, 'deep', 'Deep');
  col(water, state.water, 'shallow', 'Shallow');
  num(water, state.water, 'caustics', 0, 3, 0.01, 'Caustics');
  num(water, state.water, 'floorCaustics', 0, 3, 0.01, 'Floor caustics');
  num(water, state.water, 'speed', 0, 3, 0.01, 'Speed');

  const rib = mat.addFolder('Ribbons & lattice').close();
  col(rib, state.ribbons, 'color', 'Ribbon colour');
  num(rib, state.ribbons, 'roughness', 0, 1, 0.01, 'Ribbon roughness');
  num(rib, state.ribbons, 'wireGlow', 0, 4, 0.05, 'Wire glow');
  rib.add(state.lattice, 'pattern', ['perforated', 'hex']).name('Lattice pattern').onChange(change);
  col(rib, state.lattice, 'color', 'Lattice colour');

  const acc = mat.addFolder('Blade, pearl, stone').close();
  col(acc, state.blade, 'color', 'Blade colour');
  num(acc, state.blade, 'roughness', 0, 1, 0.01, 'Blade roughness');
  num(acc, state.blade, 'clearcoat', 0, 1, 0.01, 'Blade clearcoat');
  col(acc, state.accents, 'pearl', 'Pearl');
  col(acc, state.accents, 'stone', 'Stone');
  col(acc, state.accents, 'rim', 'Base rim');

  // Post
  const post = gui.addFolder('Post-processing').close();
  bool(post, state.post, 'bloom', 'Bloom');
  num(post, state.post, 'bloomStrength', 0, 3, 0.01, 'Bloom strength');
  num(post, state.post, 'bloomRadius', 0, 1.5, 0.01, 'Bloom radius');
  num(post, state.post, 'bloomThreshold', 0, 1, 0.01, 'Bloom threshold');
  num(post, state.post, 'vignette', 0, 1, 0.01, 'Vignette');
  num(post, state.post, 'grain', 0, 0.2, 0.001, 'Film grain');

  gui.add(handlers, 'copySettings').name('Copy settings (JSON)');
  gui.add(handlers, 'reset').name('Reset to defaults');

  gui.refresh = () => gui.controllersRecursive().forEach((c) => c.updateDisplay());
  if (window.innerWidth < 900) gui.close();
  return gui;
}
