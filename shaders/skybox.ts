import { noiseGLSL } from "./noise";

/**
 * Night sky, baked once into a cubemap (see components/game/Skybox.tsx):
 * a faint Milky Way band with a brighter galactic core, dark dust lanes,
 * unresolved star haze and a handful of distant galaxies. Very low values —
 * exposure and the grade do the rest.
 */
export const skyboxVertex = /* glsl */ `
varying vec3 vDir;
void main(){
  vDir = normalize(position);
  vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_Position = p.xyww;
}
`;

export const skyboxFragment = /* glsl */ `
${noiseGLSL}
uniform float uTime;
varying vec3 vDir;

const vec3 GAL_N = vec3(0.2637, 0.9419, 0.2072);      // galactic pole (normalised, matches Starfield.tsx)
const vec3 GAL_CORE = vec3(-0.5466, -0.0994, -0.8314); // core direction

float hash13(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }

/** Elliptical galaxy smudge centred on direction c. */
float galaxy(vec3 d, vec3 c, vec3 major, float a, float b){
  float facing = dot(d, c);
  if (facing < 0.99) return 0.0;
  vec3 t = d - c * facing;
  vec3 minor = normalize(cross(c, major));
  float u = dot(t, major) / a;
  float v = dot(t, minor) / b;
  float r2 = u * u + v * v;
  return exp(-r2 * 3.0) * 0.6 + exp(-r2 * 40.0) * 1.2;
}

void main(){
  vec3 d = normalize(vDir);
  float lat = asin(clamp(dot(d, GAL_N), -1.0, 1.0));
  float band = exp(-pow(lat / 0.15, 2.0));
  float wide = exp(-pow(lat / 0.45, 2.0));
  float core = pow(max(dot(d, GAL_CORE), 0.0), 6.0);

  float n = fbm(d * 3.6) * 0.5 + 0.5;
  float fine = fbm3(d * 16.0) * 0.5 + 0.5;
  // dark dust lanes hugging the plane
  float lanes = smoothstep(0.42, 0.72, fbm(d * 6.5 + 3.1)) * exp(-pow(lat / 0.075, 2.0));
  float rift = smoothstep(0.3, 0.8, fbm3(d * 2.2 - 1.7)) * exp(-pow((lat - 0.03) / 0.05, 2.0));

  float glow = (band * 0.6 + wide * 0.12) * (0.45 + 0.9 * n) * (0.55 + 0.7 * fine)
             + core * band * 1.4 + core * wide * 0.25;
  glow *= 1.0 - clamp(lanes * 0.9 + rift * 0.7, 0.0, 0.95);

  vec3 col = vec3(0.0025, 0.003, 0.0055);
  vec3 bandCol = mix(vec3(0.70, 0.77, 0.95), vec3(1.0, 0.84, 0.62), clamp(core * 1.5 + 0.25 * n, 0.0, 1.0));
  col += bandCol * glow * 0.05;
  // reddish-brown dust edges catching light
  col += vec3(0.35, 0.18, 0.1) * lanes * band * 0.012;

  // unresolved stars: fine speckle, mostly in the band
  float speck = pow(hash13(floor(d * 700.0)), 80.0);
  col += vec3(0.95, 0.93, 1.0) * speck * (band * 0.5 + 0.08) * 0.25;

  // distant galaxies
  col += vec3(0.95, 0.88, 0.8) * 0.02 * (
      galaxy(d, normalize(vec3(0.62, 0.55, -0.56)), normalize(vec3(0.3, -0.6, 0.2)), 0.012, 0.004)
    + galaxy(d, normalize(vec3(-0.7, 0.62, 0.35)), normalize(vec3(0.1, 0.4, 0.9)), 0.008, 0.005)
    + galaxy(d, normalize(vec3(0.15, -0.75, 0.64)), normalize(vec3(0.9, 0.2, 0.1)), 0.01, 0.0025)
    + galaxy(d, normalize(vec3(-0.25, 0.3, 0.92)), normalize(vec3(0.5, 0.8, -0.1)), 0.006, 0.004)
    + galaxy(d, normalize(vec3(0.86, -0.2, 0.47)), normalize(vec3(-0.2, 0.9, 0.3)), 0.007, 0.002));

  gl_FragColor = vec4(col, 1.0);
}
`;

/** Point stars rendered at infinity (z = w), crisp gaussian cores, no twinkle. */
export const starsVertex = /* glsl */ `
attribute float aSize;
attribute vec3 aColor;
uniform float uPixelRatio;
varying vec3 vColor;
void main(){
  vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_Position = p.xyww;
  vColor = aColor;
  gl_PointSize = aSize * uPixelRatio;
}
`;

export const starsFragment = /* glsl */ `
varying vec3 vColor;
void main(){
  vec2 c = gl_PointCoord - 0.5;
  float d2 = dot(c, c);
  float a = exp(-d2 * 28.0);
  if (a < 0.01) discard;
  gl_FragColor = vec4(vColor * a, a);
}
`;
