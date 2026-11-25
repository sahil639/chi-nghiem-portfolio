// Materials. Custom looks (gradient acrylic, water caustics) are injected into
// MeshStandardMaterial so they still receive lights, shadows and reflections.
import * as THREE from 'three';
import { latticeTextures, speckleTexture } from './geometry.js';

// Adapted from the public-domain "tileable water caustic" shader.
const CAUSTIC_GLSL = /* glsl */ `
float caustic(vec2 uv, float time) {
  vec2 p = uv * 6.2831853 - 250.0;
  vec2 i = p;
  float c = 1.0;
  float inten = 0.005;
  for (int n = 0; n < 4; n++) {
    float t = time * (1.0 - (3.5 / float(n + 1)));
    i = p + vec2(cos(t - i.x) + sin(t + i.y), sin(t - i.y) + cos(t + i.x));
    c += 1.0 / length(vec2(p.x / (sin(i.x + t) / inten), p.y / (cos(i.y + t) / inten)));
  }
  c /= 4.0;
  c = 1.17 - pow(c, 1.4);
  return clamp(pow(abs(c), 8.0), 0.0, 1.0);
}`;

// Shared uniforms: update .value and every material using them follows.
export function createUniforms() {
  return {
    uTime: { value: 0 },
    uSpeed: { value: 0.6 },
    uDeep: { value: new THREE.Color() },
    uShallow: { value: new THREE.Color() },
    uCaustics: { value: 0.5 },
    uFloorCaustics: { value: 0.5 },
    uGlowColor: { value: new THREE.Color() },
    uBaseRadius: { value: 3.6 },
    uTop: { value: new THREE.Color() },
    uBottom: { value: new THREE.Color() },
    uOpacity: { value: 0.2 },
    uStripes: { value: 0.2 },
  };
}

function inject(material, key, uniforms, { vertexHead = '', vertexBody = '', fragmentHead = '', replace = [] }) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = vertexHead + '\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n' + vertexBody,
    );
    let frag = fragmentHead + '\n' + shader.fragmentShader;
    for (const [from, to] of replace) frag = frag.replace(from, to);
    shader.fragmentShader = frag;
  };
  material.customProgramCacheKey = () => key;
  return material;
}

function waterMaterial(u) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.12, metalness: 0 });
  return inject(m, 'se-water', u, {
    vertexHead: 'varying vec2 vLocal;',
    vertexBody: 'vLocal = position.xy;',
    fragmentHead: `varying vec2 vLocal;
      uniform float uTime, uSpeed, uCaustics, uBaseRadius;
      uniform vec3 uDeep, uShallow;
      ${CAUSTIC_GLSL}`,
    replace: [
      ['vec4 diffuseColor = vec4( diffuse, opacity );', `
        float rr = length(vLocal) / uBaseRadius;
        vec3 waterCol = mix(uDeep, uShallow, smoothstep(0.1, 1.0, rr));
        float cst = caustic(vLocal * 0.16, uTime * uSpeed);
        vec4 diffuseColor = vec4(waterCol, opacity);`],
      ['#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += mix(uShallow, vec3(1.0), 0.6) * cst * uCaustics;`],
    ],
  });
}

// Polished floor with the light-through-water halo around the base.
function floorMaterial(u) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.3, metalness: 0, envMapIntensity: 0.35 });
  return inject(m, 'se-floor', u, {
    vertexHead: 'varying vec2 vLocal;',
    vertexBody: 'vLocal = position.xy;',
    fragmentHead: `varying vec2 vLocal;
      uniform float uTime, uSpeed, uFloorCaustics, uBaseRadius;
      uniform vec3 uGlowColor;
      ${CAUSTIC_GLSL}`,
    replace: [
      ['#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float fr = length(vLocal);
        float halo = smoothstep(uBaseRadius - 0.05, uBaseRadius + 0.25, fr) * (1.0 - smoothstep(uBaseRadius, uBaseRadius + 3.2, fr));
        float fc = caustic(vLocal * 0.2, uTime * uSpeed * 0.8);
        totalEmissiveRadiance += uGlowColor * halo * (fc * 1.4 + 0.12) * uFloorCaustics;`],
    ],
  });
}

// Acrylic slice: vertical colour gradient + fine engraved stripes.
export function mountainMaterial(u, height) {
  const m = new THREE.MeshStandardMaterial({
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    roughness: 0.2,
    metalness: 0,
  });
  const uHeight = { value: height };
  m.userData.uHeight = uHeight;
  return inject(m, 'se-mountain', { ...u, uHeight }, {
    vertexHead: 'varying vec2 vM;',
    vertexBody: 'vM = position.xy;',
    fragmentHead: `varying vec2 vM;
      uniform float uHeight, uOpacity, uStripes;
      uniform vec3 uTop, uBottom;`,
    replace: [
      ['vec4 diffuseColor = vec4( diffuse, opacity );', `
        float hN = clamp(vM.y / uHeight, 0.0, 1.0);
        vec3 acr = mix(uBottom, uTop, smoothstep(0.4, 0.95, hN));
        float st = pow(abs(sin(vM.x * 38.0 + sin(vM.y * 2.7) * 1.4)), 60.0);
        acr += st * uStripes;
        vec4 diffuseColor = vec4(acr, uOpacity * mix(1.0, 0.8, hN) + st * uStripes * 0.5);`],
    ],
  });
}

export function createMaterials(u) {
  const lattice = latticeTextures();
  const speckle = speckleTexture();

  return {
    textures: { lattice, speckle },
    water: waterMaterial(u),
    floor: floorMaterial(u),
    edge: new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.28, depthWrite: false }),
    rim: new THREE.MeshPhysicalMaterial({ roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.2 }),
    ribbon: new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.4 }),
    wire: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, roughness: 0.3 }),
    lattice: new THREE.MeshStandardMaterial({
      side: THREE.DoubleSide,
      roughness: 0.45,
      alphaMap: lattice.perforated,
      alphaTest: 0.5,
      transparent: false,
    }),
    stone: new THREE.MeshStandardMaterial({ map: speckle, roughness: 0.85, bumpMap: speckle, bumpScale: 1.2 }),
    blade: new THREE.MeshPhysicalMaterial({ clearcoat: 1, clearcoatRoughness: 0.08 }),
    pearl: new THREE.MeshStandardMaterial({ metalness: 1, roughness: 0.22 }),
  };
}
