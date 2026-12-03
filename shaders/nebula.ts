import { noiseGLSL } from "./noise";

/**
 * Volumetric-looking nebula from camera-facing instanced quads. Each quad
 * samples 3D fbm at its world position, so overlapping sheets read as depth.
 */
export const nebulaVertex = /* glsl */ `
attribute float aScale;
attribute float aSeed;
varying vec2 vUv;
varying float vSeed;
varying vec3 vCenter;
varying float vCamDist;
void main(){
  vUv = uv;
  vSeed = aSeed;
  vec4 center = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  vCenter = center.xyz;
  vec4 mv = viewMatrix * center;
  mv.xy += position.xy * aScale;
  vCamDist = -mv.z;
  gl_Position = projectionMatrix * mv;
}
`;

export const nebulaFragment = /* glsl */ `
${noiseGLSL}
uniform float uTime;
uniform float uOpacity;
uniform vec3 uRust;
uniform vec3 uAmber;
uniform vec3 uCyan;
varying vec2 vUv;
varying float vSeed;
varying vec3 vCenter;
varying float vCamDist;
void main(){
  vec2 c = vUv - 0.5;
  float r = length(c) * 2.0;
  float soft = smoothstep(1.0, 0.1, r);
  vec3 p = vec3(c * 3.0, vSeed * 10.0) + vCenter * 0.02;
  float d = fbm(p + vec3(0.0, 0.0, uTime * 0.02));
  float wisps = fbm3(p * 2.3 - uTime * 0.015);
  float density = smoothstep(-0.2, 0.7, d + wisps * 0.4) * soft;
  vec3 col = mix(uRust, uAmber, smoothstep(0.2, 0.8, d));
  col = mix(col, uCyan, smoothstep(0.55, 0.9, wisps) * 0.55);
  // fade sheets that are right on top of the camera (no hard planes when flying through)
  float near = smoothstep(2.0, 14.0, vCamDist);
  float a = density * uOpacity * near;
  gl_FragColor = vec4(col * a, a);
}
`;

/**
 * Volumetric nebula (medium/high tiers): emission + absorption ray march
 * through a noise density inside a bounding sphere, drawn on a back-faced
 * sphere so it works from outside and from inside. Rust → amber gas with
 * cold cyan pockets, dark absorbing dust lanes, the star-facing side lit
 * brighter, jittered start to hide banding. Premultiplied output.
 */
export const nebulaVolumeVertex = /* glsl */ `
varying vec3 vWorldPos;
void main(){
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorldPos = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

export const nebulaVolumeFragment = /* glsl */ `
${noiseGLSL}
#ifndef STEPS
#define STEPS 24
#endif
uniform vec3 uCenter;
uniform float uRadius;
uniform float uTime;
uniform vec3 uSunDir;
uniform vec3 uRust;
uniform vec3 uAmber;
uniform vec3 uCyan;
uniform float uDensity;
varying vec3 vWorldPos;

float hash12(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

void main(){
  vec3 ro = (cameraPosition - uCenter) / uRadius;
  vec3 rd = normalize(vWorldPos - cameraPosition);
  float b = dot(ro, rd);
  float c = dot(ro, ro) - 1.0;
  float disc = b * b - c;
  if (disc < 0.0) discard;
  float sq = sqrt(disc);
  float t0 = max(-b - sq, 0.0);
  float t1 = -b + sq;
  if (t1 <= 0.0) discard;
  float stepLen = (t1 - t0) / float(STEPS);
  float t = t0 + hash12(gl_FragCoord.xy) * stepLen;

  vec3 col = vec3(0.0);
  float T = 1.0;
  for (int i = 0; i < STEPS; i++){
    vec3 p = ro + rd * t;
    float r = length(p);
    float shape = smoothstep(1.0, 0.3, r + fbm3(p * 1.3) * 0.25);
    if (shape > 0.0) {
      vec3 q = p * 2.1 + vec3(0.0, uTime * 0.006, 0.0);
      float n = fbm3(q) * 0.5 + 0.5;
      float lanes = fbm3(q * 1.7 + 7.3) * 0.5 + 0.5;
      float gas = max(n - 0.38, 0.0) * 2.2 * shape;
      float dust = smoothstep(0.55, 0.75, lanes) * shape;
      float lit = 0.45 + 0.55 * max(dot(normalize(p + 1e-4), uSunDir), 0.0);
      vec3 em = mix(uRust, uAmber, smoothstep(0.45, 0.85, n));
      em = mix(em, uCyan, smoothstep(0.62, 0.85, lanes) * (1.0 - dust) * 0.5);
      float sigmaE = gas * uDensity;
      float sigmaA = (gas * 0.5 + dust * 3.0) * uDensity;
      col += T * em * sigmaE * lit * stepLen * 3.0;
      T *= exp(-sigmaA * stepLen * 3.0);
      if (T < 0.03) break;
    }
    t += stepLen;
  }
  gl_FragColor = vec4(col, 1.0 - T);
}
`;
