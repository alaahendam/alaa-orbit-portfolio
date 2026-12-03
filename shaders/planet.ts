import { noiseGLSL } from "./noise";
import { bumpGLSL } from "./surface";
import { lightingGLSL } from "./lighting";

/** Ring radial density profile, shared by the ring and the planet's ring shadow. */
export const ringDensityGLSL = /* glsl */ `
float ringDensity(float t){ // t: 0 inner edge → 1 outer edge
  if (t < 0.0 || t > 1.0) return 0.0;
  float ringlet = fract(sin(floor(t * 140.0) * 12.9898) * 43758.5453);
  float bands = 0.35 + 0.22 * sin(t * 37.0 + 0.7) + 0.12 * sin(t * 113.0 + 1.3) + 0.35 * ringlet;
  float gap = 1.0 - 0.85 * exp(-pow((t - 0.62) / 0.018, 2.0));   // a Cassini-like division
  float edges = smoothstep(0.0, 0.04, t) * smoothstep(1.0, 0.9, t);
  return clamp(bands, 0.0, 1.0) * gap * edges;
}
`;

/**
 * Cargo world: ochre/rust continents with relief, dark teal oceans with a sun
 * glint, polar ice, drifting cloud decks, sparse warm port lights on the night
 * side, and the analytic shadow cast by its ring.
 */
export const harborFragment = /* glsl */ `
${noiseGLSL}
${bumpGLSL}
${lightingGLSL}
${ringDensityGLSL}
uniform float uRadius;
uniform float uTime;
uniform vec3 uCenter;
uniform vec3 uRingNormal;
uniform float uRingInner;
uniform float uRingOuter;
varying vec3 vObj;
varying vec3 vNormal;
varying vec3 vWorldPos;
varying vec3 vView;

void main(){
  vec3 p = normalize(vObj);
  float land = fbm(p * 2.1 + 2.0);
  float isLand = smoothstep(-0.01, 0.04, land);
  float relief = isLand * (fbm3(p * 9.0) * 0.5 + 0.5);
  float ice = smoothstep(0.82, 0.9, abs(p.y) + fbm3(p * 5.0) * 0.06);

  vec3 nGeo = normalize(vNormal);
  vec3 n = perturbNormal(nGeo, vWorldPos, relief * uRadius * 0.006, 1.0);
  vec3 v = normalize(vView);
  vec3 l = sunDir(vWorldPos);

  vec3 desert = mix(vec3(0.26, 0.15, 0.07), vec3(0.4, 0.26, 0.13), fbm3(p * 6.0) * 0.5 + 0.5);
  vec3 rust = vec3(0.22, 0.09, 0.045);
  vec3 ground = mix(desert, rust, smoothstep(0.2, 0.5, fbm3(p * 3.3 + 7.0)));
  vec3 sea = vec3(0.012, 0.04, 0.05);
  vec3 albedo = mix(sea, ground, isLand);
  albedo = mix(albedo, vec3(0.8, 0.82, 0.85), ice);

  // cloud deck drifting over the surface
  vec3 cp = p + vec3(uTime * 0.004, 0.0, uTime * 0.002);
  float cloud = smoothstep(0.12, 0.62, fbm(cp * 3.2 + fbm3(cp * 6.0) * 0.4));
  albedo = mix(albedo, vec3(0.7, 0.7, 0.69), cloud * 0.8);

  float specMask = (1.0 - isLand) * (1.0 - cloud) * (1.0 - ice);
  vec3 shadeN = mix(n, nGeo, specMask);
  vec3 col = shadeSurface(albedo, shadeN, v, l, specMask * 1.4, 90.0);

  // ring shadow: march from the surface toward the star, hit the ring plane
  float denom = dot(l, uRingNormal);
  if (abs(denom) > 1e-4) {
    float t = dot(uCenter - vWorldPos, uRingNormal) / denom;
    if (t > 0.0) {
      vec3 hit = vWorldPos + l * t;
      float r = length(hit - uCenter);
      float d = ringDensity((r - uRingInner) / (uRingOuter - uRingInner));
      col *= 1.0 - d * 0.8;
    }
  }

  // night-side port lights along coasts
  float night = smoothstep(0.08, -0.12, dot(nGeo, l));
  vec2 ll = vec2(atan(p.z, p.x), asin(p.y)) * vec2(46.0, 34.0);
  vec2 cell = fract(ll) - 0.5;
  float dotL = smoothstep(0.12, 0.0, length(cell)) * step(0.72, fract(sin(dot(floor(ll), vec2(12.9, 78.2))) * 43758.5));
  float coast = 1.0 - smoothstep(0.0, 0.05, abs(land));
  col += vec3(1.0, 0.62, 0.3) * dotL * coast * night * (1.0 - cloud) * 0.9;

  gl_FragColor = vec4(col, 1.0);
}
`;
