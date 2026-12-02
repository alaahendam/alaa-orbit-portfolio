import { noiseGLSL } from "./noise";
import { starLightGLSL } from "./common";

/** Armored moon: plate grid in spherical coords, glowing seams, equatorial trench. */
export const fortressFragment = /* glsl */ `
${noiseGLSL}
${starLightGLSL}
uniform float uTime;
uniform vec3 uSeam;
varying vec3 vPos;
varying vec3 vNormal;
varying vec3 vWorldPos;
varying vec3 vView;

void main(){
  vec3 n = normalize(vPos);
  float lat = asin(clamp(n.y, -1.0, 1.0));
  float lon = atan(n.z, n.x);
  vec2 g = vec2(lon * 7.0 / 3.14159, lat * 9.0 / 3.14159);
  // stagger rows like armour plating
  g.x += step(1.0, mod(floor(g.y), 2.0)) * 0.5;
  vec2 f = fract(g);
  float seam = min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y));
  float line = 1.0 - smoothstep(0.0, 0.045, seam);
  float plateTone = 0.75 + 0.25 * fract(sin(dot(floor(g), vec2(12.9898, 78.233))) * 43758.5453);
  float grime = fbm3(n * 6.0) * 0.5 + 0.5;
  vec3 base = vec3(0.17, 0.18, 0.2) * plateTone * (0.7 + 0.5 * grime);
  float diff = starDiffuse(normalize(vNormal), vWorldPos);
  float rim = pow(1.0 - max(dot(normalize(vNormal), normalize(vView)), 0.0), 3.0);
  vec3 col = base * (0.08 + diff * 1.25) + vec3(0.48, 0.95, 1.0) * rim * 0.25;
  col *= 1.0 - line * 0.6;
  // pulses running along the seams
  float pulse = smoothstep(0.85, 1.0, sin(lon * 3.0 + lat * 5.0 - uTime * 1.6));
  float trench = 1.0 - smoothstep(0.02, 0.07, abs(lat));
  col += uSeam * line * (0.25 + pulse * 1.6);
  col += uSeam * trench * (1.4 + 0.6 * sin(uTime * 3.0 + lon * 10.0));
  gl_FragColor = vec4(col, 1.0);
}
`;
