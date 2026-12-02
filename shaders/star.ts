import { noiseGLSL } from "./noise";

/** Plasma surface: two fbm layers (convection + granulation) through an ember→white ramp. */
export const starFragment = /* glsl */ `
${noiseGLSL}
uniform float uTime;
uniform float uPulse;
varying vec3 vPos;
varying vec3 vNormal;
varying vec3 vView;

vec3 ramp(float t){
  vec3 c0 = vec3(0.35, 0.05, 0.01);
  vec3 c1 = vec3(0.95, 0.28, 0.05);
  vec3 c2 = vec3(1.00, 0.58, 0.20);
  vec3 c3 = vec3(1.00, 0.92, 0.78);
  if (t < 0.33) return mix(c0, c1, t / 0.33);
  if (t < 0.66) return mix(c1, c2, (t - 0.33) / 0.33);
  return mix(c2, c3, (t - 0.66) / 0.34);
}

void main(){
  vec3 p = normalize(vPos);
  float flow = fbm(p * 2.1 + vec3(0.0, uTime * 0.04, uTime * 0.02));
  float gran = fbm(p * 7.5 + flow * 1.6 - vec3(uTime * 0.07));
  float spots = smoothstep(0.35, 0.6, fbm3(p * 1.4 + 3.0 + uTime * 0.01));
  float t = clamp(0.58 + 0.32 * flow + 0.28 * gran - spots * 0.35, 0.0, 1.0);
  float fres = pow(1.0 - max(dot(normalize(vNormal), normalize(vView)), 0.0), 2.2);
  vec3 col = ramp(t) * (2.0 + 1.4 * max(gran, 0.0) + uPulse * 0.6);
  col = mix(col, vec3(1.0, 0.36, 0.06) * 2.4, fres * 0.7);
  gl_FragColor = vec4(col, 1.0);
}
`;

/**
 * Corona on a camera-facing quad: radial falloff from the limb outward with
 * slowly churning rays (noise in polar coordinates). Additive.
 * uStarR = star radius as a fraction of the quad's half-size.
 */
export const coronaFragment = /* glsl */ `
${noiseGLSL}
uniform float uTime;
uniform float uPulse;
uniform float uStarR;
varying vec2 vUv;

void main(){
  vec2 c = (vUv - 0.5) * 2.0;
  float r = length(c);
  float ang = atan(c.y, c.x);
  float h = max(r - uStarR, 0.0) / (1.0 - uStarR);
  float rays = fbm3(vec3(cos(ang) * 2.5, sin(ang) * 2.5, uTime * 0.08 - h * 1.5)) * 0.5 + 0.5;
  float fall = exp(-h * (5.5 - rays * 3.0));
  float a = fall * smoothstep(1.0, 0.75, r) * step(uStarR * 0.98, r) * (0.75 + uPulse * 0.35);
  vec3 col = mix(vec3(1.0, 0.3, 0.05), vec3(1.0, 0.7, 0.38), fall) * 1.6;
  gl_FragColor = vec4(col * a, a);
}
`;
