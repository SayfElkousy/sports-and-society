import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';

/** Sun direction for a late New York afternoon: low in the south-west, long shadows to the north-east. */
export const SUN_OFFSET = new THREE.Vector3(-84, 50, 60);

const SKY_TOP = 0x3d82c8;
const SKY_HORIZON = 0xffd7a2;
export const HAZE = 0xf0d0a6;

function skyMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      top: { value: new THREE.Color(SKY_TOP) },
      horizon: { value: new THREE.Color(SKY_HORIZON) },
      sunDir: { value: SUN_OFFSET.clone().normalize() },
    },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform vec3 top;
uniform vec3 horizon;
uniform vec3 sunDir;
varying vec3 vP;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i = floor(p); vec2 f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
void main() {
  float h = clamp(vP.y, -0.2, 1.0);
  vec3 c = mix(horizon, top, pow(clamp(h * 1.5, 0.0, 1.0), 0.62));
  // warm glow toward the low sun
  float s = max(dot(vP, sunDir), 0.0);
  c += vec3(1.0, 0.72, 0.42) * (pow(s, 4.0) * 0.28 + pow(s, 40.0) * 0.6 + pow(s, 900.0) * 3.0);
  // a few soft painted cloud bands
  vec2 uv = vP.xz / max(vP.y + 0.25, 0.05) * 1.6;
  float n = noise(uv * 1.3) * 0.6 + noise(uv * 3.1) * 0.3 + noise(uv * 7.0) * 0.1;
  float cl = smoothstep(0.55, 0.85, n) * smoothstep(0.02, 0.25, h) * (1.0 - smoothstep(0.55, 0.9, h));
  c = mix(c, mix(vec3(1.0, 0.93, 0.84), vec3(1.0, 0.8, 0.62), s), cl * 0.55);
  // haze below the horizon line so the city edge melts into it
  c = mix(c, horizon * 0.96, smoothstep(0.02, -0.12, h));
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
  });
}

/** Warm late-afternoon light: a low sun, a cool sky fill, a hazy horizon and a painted sky dome. */
export function createScene(quality: 'low' | 'medium' | 'high') {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(SKY_HORIZON);
  scene.fog = new THREE.Fog(HAZE, 120, quality === 'low' ? 360 : 560);

  // cool sky above, warm bounce from brick and asphalt below: shadows read blue, faces read gold
  const hemi = new THREE.HemisphereLight(0xb9d4ff, 0xb48a66, quality === 'low' ? 1.8 : 1.5);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffcf94, quality === 'low' ? 2.8 : 3.7);
  sun.position.copy(SUN_OFFSET);
  sun.castShadow = quality !== 'low';
  const size = quality === 'high' ? 4096 : 2048;
  sun.shadow.mapSize.set(size, size);
  const ext = quality === 'high' ? 95 : 70;
  Object.assign(sun.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 1, far: 380 });
  sun.shadow.bias = -0.0003;
  sun.shadow.normalBias = 0.05;
  scene.add(sun, sun.target);
  // light thrown back off the sunlit side of the street, so façades in shade stay readable
  const bounce = new THREE.DirectionalLight(0xffb98a, quality === 'low' ? 0.45 : 0.62);
  bounce.position.set(70, 30, -60);
  const skyfill = new THREE.DirectionalLight(0x9cc4ff, 0.32);
  skyfill.position.set(10, 60, 80);
  scene.add(bounce, skyfill);

  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), skyMaterial());
  sky.renderOrder = -1;
  scene.add(sky);
  return { scene, sun, hemi, sky };
}

/** An environment map from the same sky, for glass, metal and the car's paint. */
export function skyEnvironment(renderer: THREE.WebGLRenderer) {
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), skyMaterial()));
  // a band of warm "city" below the horizon so reflections are not only sky
  const ground = new THREE.Mesh(new THREE.CylinderGeometry(9.5, 9.5, 6, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0x6d5446, side: THREE.BackSide }));
  ground.position.y = -3;
  s.add(ground);
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(s, 0.02);
  pm.dispose();
  return rt.texture;
}

export function createRenderer(canvas: HTMLCanvasElement, quality: 'low' | 'medium' | 'high') {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  // neutral: keeps painted colour true in murals and courts, and still rolls off highlights
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.shadowMap.enabled = quality !== 'low';
  renderer.shadowMap.type = THREE.PCFShadowMap;
  return renderer;
}

/**
 * Desktop: the city is drawn into a multisampled HDR target, bright things bloom a little, and one grade pass adds
 * warmth, contrast and a soft vignette. Phones and low quality draw straight to the screen.
 * (Screen-space ambient occlusion was tried earlier and cost about two-thirds of the frame rate for a faint
 * difference; occlusion is baked into the geometry and the contact shadows instead.)
 */
export function createPost(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, quality: 'low' | 'medium' | 'high') {
  if (quality === 'low') return { render: () => renderer.render(scene, camera), setSize: (_w: number, _h: number, _dpr: number) => {} };
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: quality === 'high' ? 4 : 2 });
  const comp = new EffectComposer(renderer, rt);
  comp.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.26, 0.45, 1.45);
  comp.addPass(bloom);
  comp.addPass(new OutputPass());
  const grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv;
void main(){
  vec3 c = texture2D(tDiffuse, vUv).rgb;
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  // a gentle S curve, cooler shadows, warmer highlights, a little more colour
  c = mix(c, c * c * (3.0 - 2.0 * c), 0.28);
  c = mix(vec3(l), c, 1.1);
  c += vec3(-0.012, -0.002, 0.02) * (1.0 - smoothstep(0.0, 0.45, l));
  c += vec3(0.028, 0.012, -0.018) * smoothstep(0.5, 1.0, l);
  float d = distance(vUv, vec2(0.5, 0.52));
  c *= 1.0 - smoothstep(0.42, 0.95, d) * 0.26;
  gl_FragColor = vec4(c, 1.0);
}`,
  });
  comp.addPass(grade);
  return {
    render: () => comp.render(),
    setSize: (w: number, h: number, dpr: number) => {
      comp.setPixelRatio(dpr);
      comp.setSize(w, h);
      // bloom does not need full resolution
      bloom.setSize(Math.max(2, (w * dpr) / 4), Math.max(2, (h * dpr) / 4));
    },
  };
}
