/**
 * Rooms behind the windows. Each pane traces its view ray into a small box room (walls, floor, ceiling,
 * a poster, a lamp), so glass has depth instead of being a dark rectangle, and reflects the sky at
 * grazing angles. No extra geometry: it all happens in the window's fragment shader.
 */
import * as THREE from 'three';

export function windowMaterial(paneW: number, paneH: number, lit: boolean) {
  const m = new THREE.MeshBasicMaterial({ color: 0xffffff });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vRP; varying vec3 vRV; varying vec3 vRN; varying vec3 vRW; varying vec2 vRD; varying float vRS;`,
      )
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
{
  mat4 im = modelMatrix;
  #ifdef USE_INSTANCING
  im = modelMatrix * instanceMatrix;
  #endif
  vec2 ls = vec2(length(im[0].xyz), length(im[1].xyz));
  vec4 wp = im * vec4(position, 1.0);
  vec3 d = wp.xyz - cameraPosition;
  vRP = vec3(position.xy * ls, 0.0);
  vRV = vec3(dot(d, im[0].xyz / ls.x), dot(d, im[1].xyz / ls.y), dot(d, normalize(im[2].xyz)));
  vRN = normalize(im[2].xyz);
  vRW = d;
  vRD = vec2(${paneW.toFixed(3)}, ${paneH.toFixed(3)}) * ls;
  vRS = fract(sin(dot(im[3].xyz, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
}`,
      );
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vRP; varying vec3 vRV; varying vec3 vRN; varying vec3 vRW; varying vec2 vRD; varying float vRS;
float rH(float n){ return fract(sin(n * 91.345) * 47453.5453); }
vec3 rPal(float t){ return 0.62 + 0.26 * cos(6.2831 * (vec3(0.0, 0.16, 0.3) + t)); }
vec3 rSky(vec3 d){ float h = clamp(d.y, 0.0, 1.0); return d.y < 0.02 ? vec3(0.2, 0.16, 0.13) : mix(vec3(0.86, 0.78, 0.66), vec3(0.3, 0.5, 0.74), pow(h, 0.5)); }`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
{
  vec3 rd = normalize(vRV);
  vec3 p = vRP;
  float D = 2.6 + 2.2 * rH(vRS * 7.0);
  float hw = vRD.x * 0.5 + 0.35 + rH(vRS * 3.0);
  float top = vRD.y * 0.5 + 0.35;
  float bot = -vRD.y * 0.5 - 0.85;
  float tx = (sign(rd.x) * hw - p.x) / (abs(rd.x) < 1e-4 ? 1e-4 : rd.x);
  float ty = ((rd.y > 0.0 ? top : bot) - p.y) / (abs(rd.y) < 1e-4 ? 1e-4 : rd.y);
  float tz = -D / min(rd.z, -1e-3);
  float t = min(min(abs(tx), abs(ty)), tz);
  vec3 q = p + rd * t;
  vec3 wall = rPal(rH(vRS * 5.0)) * 0.9;
  vec3 c;
  if (t == tz) {
    c = wall;
    // a poster, a pennant or a shelf on the back wall
    vec2 a = q.xy - vec2((rH(vRS * 11.0) - 0.5) * hw, 0.1);
    float pw = 0.28 + 0.25 * rH(vRS * 13.0);
    if (abs(a.x) < pw && abs(a.y) < pw * 1.3) c = rPal(rH(vRS * 17.0) + 0.4) * (abs(a.x) > pw * 0.8 || abs(a.y) > pw * 1.15 ? 0.5 : 1.0);
    if (q.y < bot + 0.95) c = mix(c, rPal(rH(vRS * 19.0)) * 0.55, step(0.35, rH(floor(q.x * 1.4) + vRS * 23.0)));
  } else if (abs(tx) < abs(ty)) c = wall * 0.72;
  else c = rd.y > 0.0 ? vec3(0.8, 0.77, 0.7) : vec3(0.42, 0.29, 0.2);
  float depth = -q.z / D;
  ${
    lit
      ? `float lamp = exp(-2.2 * length(q - vec3((rH(vRS * 29.0) - 0.5) * hw, top - 0.4, -D * 0.6)));
  c *= vec3(1.0, 0.82, 0.55) * (0.85 + 1.4 * lamp);`
      : 'c *= mix(0.55, 0.2, depth) * vec3(0.95, 1.0, 1.08);'
  }
  vec3 wr = reflect(normalize(vRW), vRN);
  float f = pow(1.0 - clamp(-dot(normalize(vRW), vRN), 0.0, 1.0), 3.0);
  float k = ${lit ? '0.04 + 0.5' : '0.12 + 0.72'} * f;
  diffuseColor.rgb = mix(c, rSky(wr) * ${lit ? '0.8' : '0.95'}, clamp(k, 0.0, 0.9)) * mix(vec3(1.0), diffuseColor.rgb, 0.25);
}`,
      );
  };
  m.customProgramCacheKey = () => `room-${lit}-${paneW}-${paneH}`;
  return m;
}
