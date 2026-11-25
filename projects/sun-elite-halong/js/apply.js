// Pushes the plain `state` object into the three.js scene.
// Called whenever a control changes and on every frame of a preset tween.
import * as THREE from 'three';

const TONE = {
  'ACES Filmic': THREE.ACESFilmicToneMapping,
  AgX: THREE.AgXToneMapping,
  Neutral: THREE.NeutralToneMapping,
  None: THREE.NoToneMapping,
};

export function applyState(s, ctx) {
  const { renderer, scene, camera, controls, lights, mats, uniforms, post } = ctx;

  // camera
  if (camera.fov !== s.camera.fov) {
    camera.fov = s.camera.fov;
    camera.updateProjectionMatrix();
  }
  controls.autoRotate = s.camera.autoRotate;
  controls.autoRotateSpeed = s.camera.autoRotateSpeed;

  // environment
  scene.background.set(s.env.background);
  scene.fog.color.set(s.env.background);
  mats.floor.color.set(s.env.floor);
  mats.floor.roughness = s.env.floorRoughness;
  renderer.toneMapping = TONE[s.env.toneMapping];
  renderer.toneMappingExposure = s.env.exposure;
  scene.environmentIntensity = s.env.envIntensity;

  lights.apply(s);

  // water
  uniforms.uDeep.value.set(s.water.deep);
  uniforms.uShallow.value.set(s.water.shallow);
  uniforms.uCaustics.value = s.water.caustics;
  uniforms.uFloorCaustics.value = s.water.floorCaustics;
  uniforms.uSpeed.value = s.water.speed;
  uniforms.uGlowColor.value.set(s.glow.color);

  // acrylic peaks
  uniforms.uTop.value.set(s.mountains.top);
  uniforms.uBottom.value.set(s.mountains.bottom);
  uniforms.uOpacity.value = s.mountains.opacity;
  uniforms.uStripes.value = s.mountains.stripes;
  mats.edge.visible = s.mountains.edges;
  mats.edge.opacity = s.mountains.edgeOpacity;

  // ribbons, lattice, accents
  mats.ribbon.color.set(s.ribbons.color);
  mats.ribbon.roughness = s.ribbons.roughness;
  mats.wire.emissiveIntensity = s.ribbons.wireGlow;
  mats.lattice.color.set(s.lattice.color);
  const alpha = mats.textures.lattice[s.lattice.pattern];
  if (mats.lattice.alphaMap !== alpha) {
    alpha.repeat.copy(mats.lattice.alphaMap.repeat);
    mats.lattice.alphaMap = alpha;
    mats.lattice.needsUpdate = true;
  }
  mats.blade.color.set(s.blade.color);
  mats.blade.roughness = s.blade.roughness;
  mats.blade.clearcoat = s.blade.clearcoat;
  mats.rim.color.set(s.accents.rim);
  mats.pearl.color.set(s.accents.pearl);
  mats.stone.color.set(s.accents.stone);

  post.apply(s.post);
}
