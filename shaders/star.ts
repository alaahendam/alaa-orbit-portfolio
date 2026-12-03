import { noiseGLSL } from "./noise";
import { cellularGLSL } from "./surface";

/**
 * Photosphere: Worley granulation cells (bright centres, dark intergranular
 * lanes), slow supergranulation, a few sunspots, and physically-motivated
 * limb darkening (dimmer and redder toward the edge). Output is HDR; the
 * exposure / bloom / ACES chain does the rest.
 */
export const starFragment = /* glsl */ `
${noiseGLSL}
${cellularGLSL}
uniform float uTime;
uniform float uDetail;
varying vec3 vObj;
varying vec3 vNormal;
varying vec3 vView;

void main(){
  vec3 p = normalize(vObj);
  float mu = max(dot(normalize(vNormal), normalize(vView)), 0.0);

  // granulation: small convective cells that slowly churn
  vec3 q = p * 26.0 + vec3(0.0, uTime * 0.02, uTime * 0.015);
  vec2 cell = cellular3(q + fbm3(p * 6.0 + uTime * 0.01) * 0.6);
  float gran = 1.0 - smoothstep(0.15, 0.75, cell.x);
  float fine = uDetail > 0.5 ? (1.0 - smoothstep(0.2, 0.8, cellular3(q * 2.3).x)) : 0.5;
  float superg = fbm3(p * 4.0 - uTime * 0.004) * 0.5 + 0.5;

  // sunspots: umbra + penumbra
  float spotField = fbm3(p * 2.6 + 11.0);
  float umbra = smoothstep(0.52, 0.6, spotField);
  float penumbra = smoothstep(0.42, 0.52, spotField) * (1.0 - umbra);

  float brightness = 0.82 + 0.16 * gran + 0.05 * fine + 0.06 * superg;
  brightness *= 1.0 - umbra * 0.82 - penumbra * 0.35;

  // limb darkening (quadratic law) + colour temperature drop toward the limb
  float limb = 1.0 - 0.62 * (1.0 - mu) - 0.22 * pow(1.0 - mu, 2.0);
  vec3 hot = vec3(1.0, 0.86, 0.64);
  vec3 cool = vec3(1.0, 0.48, 0.17);
  vec3 col = mix(cool, hot, pow(mu, 0.45)) * brightness * limb;
  gl_FragColor = vec4(col * 2.4, 1.0);
}
`;

/**
 * Corona on a camera-facing quad: soft radial falloff with faint streamers.
 * Deliberately dim — it should read as light scattering, not a cartoon glow.
 */
export const coronaFragment = /* glsl */ `
${noiseGLSL}
uniform float uTime;
uniform float uStarR;
varying vec2 vUv;

void main(){
  vec2 c = (vUv - 0.5) * 2.0;
  float r = length(c);
  if (r < uStarR * 0.995) discard;
  float ang = atan(c.y, c.x);
  float h = (r - uStarR) / (1.0 - uStarR);
  float streamers = fbm3(vec3(cos(ang) * 3.0, sin(ang) * 3.0, uTime * 0.02)) * 0.5 + 0.5;
  float fall = exp(-h * (9.0 - streamers * 4.0)) + exp(-h * 2.5) * 0.12;
  float a = fall * smoothstep(1.0, 0.7, r);
  vec3 col = mix(vec3(1.0, 0.62, 0.32), vec3(1.0, 0.9, 0.75), exp(-h * 6.0));
  gl_FragColor = vec4(col * a * 1.4, a);
}
`;
