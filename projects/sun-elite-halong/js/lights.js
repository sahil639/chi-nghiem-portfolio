// Light rig: hemisphere ambient, switchable key light, fill, and a blue
// under-glow sitting in the water.
import * as THREE from 'three';

const KEY_TARGET = new THREE.Vector3(0, 1, 0);

function makeKey(type) {
  let light;
  if (type === 'spot') light = new THREE.SpotLight(0xffffff, 1, 0, 0.5, 0.6, 2);
  else if (type === 'point') light = new THREE.PointLight(0xffffff, 1, 0, 2);
  else light = new THREE.DirectionalLight(0xffffff, 1);

  light.userData.type = type;
  light.shadow.mapSize.set(2048, 2048);
  light.shadow.bias = -0.0004;
  light.shadow.normalBias = 0.02;
  if (light.isDirectionalLight) {
    Object.assign(light.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 0.5, far: 40 });
  }
  if (light.target) light.target.position.copy(KEY_TARGET);
  return light;
}

export function createLights(scene) {
  const hemi = new THREE.HemisphereLight();
  const fill = new THREE.DirectionalLight();
  const glow = new THREE.PointLight(0xffffff, 1, 9, 2);
  scene.add(hemi, fill, glow);

  const rig = { hemi, fill, glow, key: makeKey('directional') };
  scene.add(rig.key);
  if (rig.key.target) scene.add(rig.key.target);

  rig.apply = (s) => {
    hemi.color.set(s.hemi.sky);
    hemi.groundColor.set(s.hemi.ground);
    hemi.intensity = s.hemi.intensity;

    if (rig.key.userData.type !== s.key.type) {
      scene.remove(rig.key);
      if (rig.key.target) scene.remove(rig.key.target);
      rig.key.dispose();
      rig.key = makeKey(s.key.type);
      scene.add(rig.key);
      if (rig.key.target) scene.add(rig.key.target);
    }
    const key = rig.key;
    key.color.set(s.key.color);
    key.position.set(s.key.x, s.key.y, s.key.z);
    // Point/spot lights fall off with distance²; scale so one slider value
    // looks about the same regardless of light type.
    key.intensity = s.key.type === 'directional'
      ? s.key.intensity
      : s.key.intensity * key.position.distanceToSquared(KEY_TARGET);
    if (key.isSpotLight) {
      key.angle = s.key.angle;
      key.penumbra = s.key.penumbra;
    }
    key.castShadow = s.key.shadows;

    fill.color.set(s.fill.color);
    fill.intensity = s.fill.intensity;
    fill.position.set(s.fill.x, s.fill.y, s.fill.z);

    glow.color.set(s.glow.color);
    glow.intensity = s.glow.intensity;
    glow.position.set(0, s.glow.y, 0.2);
  };

  return rig;
}
