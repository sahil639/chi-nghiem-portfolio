// Camera moves between presets. Interpolates in spherical coordinates around
// the orbit target so the camera swings around the model instead of cutting
// through it.
import * as THREE from 'three';
import { tween, ease } from './tween.js';

let current = null;

export function flyTo({ camera, controls, state }, preset, { duration = 1400, onDone } = {}) {
  current?.cancel();

  const fromTarget = controls.target.clone();
  const toTarget = new THREE.Vector3(...preset.target);
  const from = new THREE.Spherical().setFromVector3(camera.position.clone().sub(fromTarget));
  const to = new THREE.Spherical().setFromVector3(new THREE.Vector3(...preset.position).sub(toTarget));
  // take the short way round
  const dTheta = THREE.MathUtils.euclideanModulo(to.theta - from.theta + Math.PI, Math.PI * 2) - Math.PI;
  const fromFov = state.camera.fov;
  const toFov = preset.fov ?? fromFov;
  const sph = new THREE.Spherical();

  current = tween({
    duration,
    easing: ease.inOutCubic,
    onUpdate: (k) => {
      controls.target.lerpVectors(fromTarget, toTarget, k);
      sph.set(
        THREE.MathUtils.lerp(from.radius, to.radius, k),
        THREE.MathUtils.lerp(from.phi, to.phi, k),
        from.theta + dTheta * k,
      );
      camera.position.setFromSpherical(sph).add(controls.target);
      state.camera.fov = THREE.MathUtils.lerp(fromFov, toFov, k);
      camera.fov = state.camera.fov;
      camera.updateProjectionMatrix();
    },
    onComplete: () => {
      current = null;
      onDone?.();
    },
  });
  return current;
}

export function cancelFlight() {
  current?.cancel();
  current = null;
}

// Jump instantly (used to set the intro's starting shot).
export function placeCamera({ camera, controls }, preset) {
  controls.target.set(...preset.target);
  camera.position.set(...preset.position);
  if (preset.fov) camera.fov = preset.fov;
  camera.updateProjectionMatrix();
}

export function currentCameraAsPreset({ camera, controls }) {
  const r = (v) => Math.round(v * 100) / 100;
  return {
    position: camera.position.toArray().map(r),
    target: controls.target.toArray().map(r),
    fov: r(camera.fov),
  };
}
