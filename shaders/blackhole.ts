import { noiseGLSL } from "./noise";

/**
 * Accretion disk on a RingGeometry: differential rotation (inner rings faster),
 * temperature gradient, relativistic beaming (one side brighter).
 * uOpen fades the gate from a dim dormant ember to a blazing open gate.
 */
export const diskVertex = /* glsl */ `
varying vec3 vLocal;
void main(){
  vLocal = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const diskFragment = /* glsl */ `
${noiseGLSL}
uniform float uTime;
uniform float uInner;
uniform float uOuter;
uniform float uOpen;
varying vec3 vLocal;

void main(){
  float r = length(vLocal.xy);
  float t = clamp((r - uInner) / (uOuter - uInner), 0.0, 1.0);
  float ang = atan(vLocal.y, vLocal.x);
  float speed = mix(0.18, 0.9, uOpen) / (0.25 + t);
  float swirl = ang + uTime * speed;
  float n = fbm(vec3(cos(swirl) * (1.0 + t * 3.0), sin(swirl) * (1.0 + t * 3.0), t * 4.0 + uTime * 0.05));
  float streaks = fbm3(vec3(t * 30.0, swirl * 2.0, uTime * 0.1)) * 0.5 + 0.5;
  float density = smoothstep(0.0, 0.08, t) * smoothstep(1.0, 0.35, t) * (0.55 + 0.6 * n) * (0.6 + 0.6 * streaks);
  vec3 hot = vec3(1.0, 0.9, 0.75);
  vec3 warm = vec3(1.0, 0.48, 0.12);
  vec3 cold = vec3(0.45, 0.06, 0.02);
  vec3 col = mix(hot, warm, smoothstep(0.0, 0.35, t));
  col = mix(col, cold, smoothstep(0.35, 1.0, t));
  float beaming = 1.0 + 0.75 * sin(ang + 0.6);
  float intensity = mix(0.35, 3.2, uOpen) * beaming;
  vec3 dormant = vec3(0.6, 0.08, 0.02);
  col = mix(dormant * density, col * density * intensity, uOpen);
  float a = clamp(density * mix(0.55, 1.0, uOpen), 0.0, 1.0);
  gl_FragColor = vec4(col, a);
}
`;

/** Thin bright ring hugging the event horizon, always facing the camera. */
export const photonRingFragment = /* glsl */ `
uniform float uOpen;
uniform float uTime;
varying vec2 vUv;
void main(){
  vec2 c = vUv - 0.5;
  float r = length(c) * 2.0;
  float ring = exp(-pow((r - 0.82) / 0.035, 2.0));
  float halo = exp(-pow((r - 0.82) / 0.18, 2.0)) * 0.25;
  float flicker = 0.9 + 0.1 * sin(uTime * 7.0 + atan(c.y, c.x) * 5.0);
  vec3 col = mix(vec3(0.6, 0.12, 0.03), vec3(1.0, 0.75, 0.45) * 3.0, uOpen) * (ring + halo) * flicker;
  float a = clamp(ring + halo, 0.0, 1.0);
  gl_FragColor = vec4(col, a);
}
`;
