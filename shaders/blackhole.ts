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

/**
 * HERO SHOT (medium/high tiers): a per-pixel ray march through approximately
 * curved spacetime, drawn on a back-faced bounding sphere so it works from far
 * away and from inside. Units: Schwarzschild radius r_s = 1.
 *
 * Each ray integrates the well-known Cartesian form of a Schwarzschild null
 * geodesic, a = -1.5 · h² · x / r⁵ (h = |x × v|). Wherever it crosses the
 * thin disk plane inside [inner, outer] it picks up disk emission (so the far
 * side of the disk wraps over and under the hole), it is swallowed below
 * r = 1, and rays skimming r ≈ 1.5 build the photon ring on their own.
 * Output is premultiplied; escaped rays stay transparent so the background
 * (lensed separately in post) shows through.
 */
export const bhRaymarchVertex = /* glsl */ `
varying vec3 vWorldPos;
void main(){
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorldPos = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

export const bhRaymarchFragment = /* glsl */ `
${noiseGLSL}
#ifndef STEPS
#define STEPS 96
#endif
uniform vec3 uCenter;
uniform float uRs;
uniform mat3 uToLocal;
uniform float uTime;
uniform float uOpen;
uniform float uInner;
uniform float uOuter;
uniform float uBound;
varying vec3 vWorldPos;

vec4 diskSample(vec3 hit, float hr, vec3 vel){
  float x = (hr - uInner) / (uOuter - uInner);
  float ang = atan(hit.z, hit.x);
  float omega = 1.0 / pow(hr, 1.5);
  float swirl = ang - uTime * omega * 3.0;              // Keplerian differential rotation
  float n = fbm3(vec3(cos(swirl) * hr * 1.6, sin(swirl) * hr * 1.6, hr * 0.9));
  float streak = fbm3(vec3(hr * 7.0, swirl * 1.5, 0.0)) * 0.5 + 0.5;
  float dens = smoothstep(0.0, 0.05, x) * smoothstep(1.0, 0.35, x) * (0.4 + 0.8 * (n * 0.5 + 0.5)) * (0.55 + 0.6 * streak);

  // temperature falls outward
  float T = pow(uInner / hr, 0.9);
  vec3 hot = vec3(1.0, 0.9, 0.78);
  vec3 warm = vec3(1.0, 0.52, 0.18);
  vec3 cool = vec3(0.55, 0.12, 0.03);
  vec3 col = mix(cool, mix(warm, hot, smoothstep(0.55, 1.0, T)), smoothstep(0.25, 0.75, T));

  // relativistic beaming: prograde orbit about +Y, beta = sqrt(0.5 / r)
  vec3 tangent = normalize(vec3(-hit.z, 0.0, hit.x));
  float beta = clamp(sqrt(0.5 / hr), 0.0, 0.7);
  float cosT = dot(tangent, -normalize(vel));
  float D = 1.0 / (1.0 - beta * cosT);
  float beam = pow(D, 3.0);
  col = mix(col, col * vec3(0.85, 0.95, 1.15), clamp(D - 1.0, 0.0, 1.0)); // approaching side shifts bluer
  col = mix(col, col * vec3(1.1, 0.75, 0.6), clamp(1.0 - D, 0.0, 1.0));   // receding side redder

  float intensity = mix(0.18, 2.6, uOpen) * T * T * beam;
  vec3 dormant = vec3(0.5, 0.08, 0.02) * dens * T;
  vec3 emit = mix(dormant, col * intensity, uOpen);
  return vec4(emit, clamp(dens * mix(0.6, 0.95, uOpen), 0.0, 1.0));
}

void main(){
  vec3 ro = uToLocal * ((cameraPosition - uCenter) / uRs);
  vec3 rd = normalize(uToLocal * (vWorldPos - cameraPosition));

  // start at the bounding sphere (or at the camera if it's inside)
  float b = dot(ro, rd);
  float c = dot(ro, ro) - uBound * uBound;
  float disc = b * b - c;
  if (disc < 0.0) discard;
  float t0 = -b - sqrt(disc);
  vec3 pos = t0 > 0.0 ? ro + rd * t0 : ro;
  vec3 vel = rd;
  vec3 hv = cross(pos, vel);
  float h2 = dot(hv, hv);

  vec3 col = vec3(0.0);
  float alpha = 0.0;
  float minR = 1e5;
  for (int i = 0; i < STEPS; i++){
    float r = length(pos);
    minR = min(minR, r);
    if (r < 1.0) { alpha = 1.0; break; }               // swallowed: event horizon
    float dt = clamp(0.06 * r, 0.015, 0.7);
    vec3 prev = pos;
    vel += (-1.5 * h2 * pos / pow(r, 5.0)) * dt;
    pos += vel * dt;
    if (prev.y * pos.y < 0.0) {
      float f = prev.y / (prev.y - pos.y);
      vec3 hit = mix(prev, pos, f);
      float hr = length(hit.xz);
      if (hr > uInner && hr < uOuter) {
        vec4 d = diskSample(hit, hr, vel);
        col += (1.0 - alpha) * d.rgb * d.a;
        alpha += (1.0 - alpha) * d.a;
        if (alpha > 0.98) break;
      }
    }
    if (r > uBound && dot(pos, vel) > 0.0) break;     // escaped
  }

  // faint glow from rays that skimmed the photon sphere
  float ring = exp(-pow((minR - 1.5) / 0.05, 2.0)) * (1.0 - alpha);
  col += vec3(1.0, 0.8, 0.6) * ring * mix(0.15, 1.2, uOpen);
  alpha = max(alpha, ring * 0.4);

  gl_FragColor = vec4(col, alpha);
}
`;
