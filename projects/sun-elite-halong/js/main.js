// Entry point: wires renderer, scene, model, lights, post, GUI and presets.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

import { MODEL, DEFAULT_STATE, CAMERA_PRESETS, LIGHT_PRESETS, FINISH_PRESETS } from './config.js';
import { clone, pick, lerpInto } from './state.js';
import { tween, updateTweens, ease } from './tween.js';
import { createUniforms, createMaterials } from './materials.js';
import { buildStage, buildSculpture, loadGlb } from './model.js';
import { createLights } from './lights.js';
import { createPost } from './postfx.js';
import { applyState } from './apply.js';
import { flyTo, cancelFlight, placeCamera, currentCameraAsPreset } from './camera.js';
import { buildGui } from './gui.js';
import { createLoader, presetRow, createToast } from './ui.js';

const viewerEl = document.getElementById('viewer');
const canvas = document.getElementById('scene');
const loader = createLoader(document.getElementById('loader'));
const toast = createToast(document.getElementById('toast'));
const nextFrame = () => new Promise((r) => requestAnimationFrame(r));

const state = clone(DEFAULT_STATE);

async function init() {
  loader.set(0.05, 'Setting up the studio');
  await nextFrame();

  // Renderer / scene / camera ---------------------------------------------------
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  const dpr = Math.min(window.devicePixelRatio, 2);
  renderer.setPixelRatio(dpr);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color();
  scene.fog = new THREE.Fog(0xffffff, 24, 55);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(state.camera.fov, 1, 0.1, 200);
  const controls = new OrbitControls(camera, canvas);
  Object.assign(controls, {
    enableDamping: true,
    dampingFactor: 0.07,
    minDistance: 2.5,
    maxDistance: 26,
    maxPolarAngle: Math.PI / 2 - 0.03,
    screenSpacePanning: true,
    enableZoom: false,
  });
  // Scroll-zoom only while the pointer is engaged with the viewer, so the
  // page still scrolls normally when you pass over it.
  canvas.addEventListener('pointerdown', () => { controls.enableZoom = true; viewerEl.classList.add('is-engaged'); });
  canvas.addEventListener('pointerleave', () => { controls.enableZoom = false; viewerEl.classList.remove('is-engaged'); });

  const uniforms = createUniforms();
  const mats = createMaterials(uniforms);
  const lights = createLights(scene);
  const post = createPost(renderer, scene, camera);
  const ctx = { renderer, scene, camera, controls, lights, mats, uniforms, post, state };
  window.viewer = ctx; // handy for poking at the scene from the dev console

  // Model -------------------------------------------------------------------------
  buildStage(scene, mats);
  loader.set(0.12, 'Looking for the 3D model');
  const glb = await loadGlb(MODEL.url, (p) => loader.set(0.12 + p * 0.7, 'Downloading the 3D model'));
  let sculpture = null;
  if (glb) {
    glb.scale.setScalar(MODEL.scale);
    glb.position.set(...MODEL.position);
    scene.add(glb);
  } else {
    sculpture = await buildSculpture(scene, mats, uniforms, state, (p, t) => loader.set(p, t));
  }

  // Size ------------------------------------------------------------------------------
  function resize() {
    const { clientWidth: w, clientHeight: h } = viewerEl;
    renderer.setSize(w, h, false);
    post.setSize(w, h, dpr);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(viewerEl);
  resize();

  applyState(state, ctx);

  // Intro: start state -----------------------------------------------------------------
  const hero = CAMERA_PRESETS.hero;
  const start = new THREE.Vector3(...hero.position).sub(new THREE.Vector3(...hero.target));
  start.applyAxisAngle(new THREE.Vector3(0, 1, 0), -0.9).multiplyScalar(1.7).add(new THREE.Vector3(0, 4, 0));
  placeCamera(ctx, { position: start.toArray(), target: hero.target, fov: hero.fov });
  state.camera.fov = hero.fov;
  prepareIntro(sculpture);

  loader.set(0.92, 'Compiling shaders');
  await nextFrame();
  renderer.compile(scene, camera);
  loader.set(1, 'Ready');

  // Render loop (paused while the viewer is off-screen) --------------------------------
  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(viewerEl);
  const clock = new THREE.Clock();
  renderer.setAnimationLoop((now) => {
    if (!visible) return;
    updateTweens(now);
    const t = clock.getElapsedTime();
    uniforms.uTime.value = t;
    controls.update();
    post.render(t);
  });

  await loader.done();
  viewerEl.classList.add('is-ready');
  playIntro(sculpture);
  flyTo(ctx, hero, { duration: 2800 });

  // Any drag cancels a running camera move.
  controls.addEventListener('start', cancelFlight);

  // Presets, GUI, tools ---------------------------------------------------------------
  let gui;
  const refresh = () => gui?.refresh();
  let stateTween = null;

  function tweenState(target, duration) {
    stateTween?.cancel();
    const from = pick(state, target);
    stateTween = tween({
      duration,
      easing: ease.inOutCubic,
      onUpdate: (k) => {
        lerpInto(state, from, target, k);
        applyState(state, ctx);
        refresh();
      },
    });
  }

  const cameraRow = presetRow(document.querySelector('[data-presets="camera"]'), CAMERA_PRESETS,
    (key, p) => { flyTo(ctx, p); toast(p.label); }, 'hero');
  presetRow(document.querySelector('[data-presets="light"]'), LIGHT_PRESETS,
    (key, p) => { tweenState(p, 1300); toast(p.label); }, 'daylight');
  presetRow(document.querySelector('[data-presets="finish"]'), FINISH_PRESETS,
    (key, p) => { tweenState(p, 900); toast(p.label); }, 'lobby');
  controls.addEventListener('start', () => cameraRow.setActive(null));

  const handlers = {
    change: () => applyState(state, ctx),
    rebuildPeaks: () => sculpture?.rebuildPeaks(state.mountains.slices),
    peakShadows: () => sculpture?.setPeakShadows(state.mountains.castShadow),
    logCamera: () => {
      const p = currentCameraAsPreset(ctx);
      console.log('Camera preset:', JSON.stringify(p));
      navigator.clipboard?.writeText(JSON.stringify(p)).catch(() => {});
      toast('Camera copied to clipboard');
    },
    copySettings: () => {
      const json = JSON.stringify({ state, camera: currentCameraAsPreset(ctx) }, null, 2);
      console.log(json);
      navigator.clipboard?.writeText(json).catch(() => {});
      toast('Settings copied to clipboard');
    },
    reset: () => {
      const slices = state.mountains.slices;
      tweenState(clone(DEFAULT_STATE), 1000);
      if (slices !== DEFAULT_STATE.mountains.slices) {
        state.mountains.slices = DEFAULT_STATE.mountains.slices;
        handlers.rebuildPeaks();
      }
      flyTo(ctx, hero);
      cameraRow.setActive('hero');
    },
  };
  gui = buildGui(document.getElementById('gui'), state, handlers);

  document.querySelector('[data-tool="rotate"]').addEventListener('click', (e) => {
    state.camera.autoRotate = !state.camera.autoRotate;
    e.currentTarget.classList.toggle('is-active', state.camera.autoRotate);
    applyState(state, ctx);
    refresh();
  });
  document.querySelector('[data-tool="fullscreen"]').addEventListener('click', () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else viewerEl.requestFullscreen?.();
  });
  document.querySelector('[data-tool="reset"]').addEventListener('click', handlers.reset);
}

// The model assembles itself: slices rise, ribbons draw, accents pop in.
function prepareIntro(sculpture) {
  if (!sculpture) return;
  for (const { obj, kind } of sculpture.intro) {
    if (kind === 'grow') obj.scale.y = 0.001;
    if (kind === 'pop') { obj.userData.scale = obj.scale.clone(); obj.scale.setScalar(0.001); }
    if (kind === 'draw') obj.geometry.setDrawRange(0, 0);
  }
}

function playIntro(sculpture) {
  if (!sculpture) return;
  for (const { obj, kind, delay } of sculpture.intro) {
    if (kind === 'grow') {
      tween({ delay, duration: 900, easing: ease.outCubic, onUpdate: (k) => { obj.scale.y = Math.max(0.001, k); } });
    } else if (kind === 'pop') {
      const s = obj.userData.scale;
      tween({ delay, duration: 800, easing: ease.outBack, onUpdate: (k) => obj.scale.copy(s).multiplyScalar(Math.max(0.001, k)) });
    } else if (kind === 'draw') {
      const count = obj.geometry.index.count;
      tween({
        delay, duration: 1600, easing: ease.inOutCubic,
        onUpdate: (k) => obj.geometry.setDrawRange(0, Math.floor((count * k) / 3) * 3),
        onComplete: () => obj.geometry.setDrawRange(0, Infinity),
      });
    }
  }
}

init().catch((err) => {
  console.error(err);
  loader.fail('Could not start the 3D viewer. WebGL may be unavailable in this browser.');
});
