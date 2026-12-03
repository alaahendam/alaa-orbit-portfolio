import { noiseGLSL } from "./noise";
import { bumpGLSL, cellularGLSL } from "./surface";
import { lightingGLSL } from "./lighting";

/**
 * Airless cratered moon: two octaves of Worley craters (bowls + raised rims),
 * darker basaltic maria, regolith grain. Lit only by the star — the night side
 * goes to near-black.
 */
export const moonFragment = /* glsl */ `
${noiseGLSL}
${cellularGLSL}
${bumpGLSL}
${lightingGLSL}
uniform float uRadius;
uniform float uDetail;
varying vec3 vObj;
varying vec3 vNormal;
varying vec3 vWorldPos;
varying vec3 vView;

float crater(vec3 p, float scale){
  float d = cellular3(p * scale).x;
  float bowl = smoothstep(0.0, 0.42, d) - 1.0;      // -1 at centre → 0 at edge
  float rim = exp(-pow((d - 0.44) / 0.07, 2.0));
  return bowl * 0.7 + rim * 0.35;
}

void main(){
  vec3 p = normalize(vObj);
  float maria = smoothstep(0.05, 0.35, fbm3(p * 1.8 + 4.0));
  float h = crater(p, 4.0) * 1.0 + fbm3(p * 9.0) * 0.25;
  if (uDetail > 0.5) h += crater(p + 1.7, 11.0) * 0.35;
  float hw = h * uRadius * 0.012;

  vec3 n = perturbNormal(normalize(vNormal), vWorldPos, hw, 1.0);
  vec3 v = normalize(vView);
  vec3 l = sunDir(vWorldPos);

  float grain = fbm3(p * 40.0) * 0.5 + 0.5;
  vec3 albedo = mix(vec3(0.34, 0.33, 0.31), vec3(0.16, 0.16, 0.17), maria) * (0.85 + 0.25 * grain);
  vec3 col = shadeSurface(albedo, n, v, l, 0.02, 8.0);
  gl_FragColor = vec4(col, 1.0);
}
`;
