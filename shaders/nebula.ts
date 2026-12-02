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
