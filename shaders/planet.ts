import { noiseGLSL } from "./noise";
import { starLightGLSL } from "./common";

/**
 * Cargo world: ochre/rust continents, dark seas, and an amber grid of port
 * lights that only shows on the night side.
 */
export const harborFragment = /* glsl */ `
${noiseGLSL}
${starLightGLSL}
uniform float uTime;
varying vec3 vPos;
varying vec3 vNormal;
varying vec3 vWorldPos;
varying vec3 vView;

void main(){
  vec3 p = normalize(vPos);
  float land = fbm(p * 2.4 + 2.0);
  float isLand = smoothstep(-0.02, 0.06, land);
  float bands = sin(p.y * 22.0 + fbm3(p * 3.0) * 4.0) * 0.5 + 0.5;
  vec3 sea = mix(vec3(0.015, 0.03, 0.035), vec3(0.03, 0.06, 0.065), bands);
  vec3 ground = mix(vec3(0.3, 0.14, 0.05), vec3(0.52, 0.28, 0.1), bands * 0.6 + land);
  vec3 albedo = mix(sea, ground, isLand);
  vec3 n = normalize(vNormal);
  float diff = starDiffuse(n, vWorldPos);
  // port grid lights on coasts and land, night side only
  vec2 ll = vec2(atan(p.z, p.x), asin(p.y)) * vec2(18.0, 14.0);
  vec2 cell = abs(fract(ll) - 0.5);
  float grid = 1.0 - smoothstep(0.0, 0.07, min(cell.x, cell.y));
  float coast = 1.0 - smoothstep(0.0, 0.12, abs(land));
  float lights = grid * (isLand * 0.5 + coast) * smoothstep(0.25, 0.0, diff);
  lights *= 0.7 + 0.3 * sin(uTime * 2.0 + ll.x * 3.0);
  float rim = pow(1.0 - max(dot(n, normalize(vView)), 0.0), 2.5);
  vec3 col = albedo * (0.05 + diff * 1.3);
  col += vec3(1.0, 0.5, 0.15) * lights * 1.6;
  col += vec3(1.0, 0.55, 0.25) * rim * (0.15 + diff * 0.6);
  gl_FragColor = vec4(col, 1.0);
}
`;
