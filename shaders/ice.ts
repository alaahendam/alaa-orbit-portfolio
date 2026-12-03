import { noiseGLSL } from "./noise";
import { bumpGLSL, cellularGLSL } from "./surface";
import { lightingGLSL } from "./lighting";

/**
 * Icy world: pale ice plates separated by dark-blue fracture lines, glossy
 * specular with fresnel, and a cold subsurface glow just past the terminator.
 */
export const iceFragment = /* glsl */ `
${noiseGLSL}
${cellularGLSL}
${bumpGLSL}
${lightingGLSL}
uniform float uRadius;
varying vec3 vObj;
varying vec3 vNormal;
varying vec3 vWorldPos;
varying vec3 vView;

void main(){
  vec3 p = normalize(vObj);
  // fractures: ridged noise lines + plate boundaries
  float r1 = 1.0 - abs(snoise(p * 5.0));
  float r2 = 1.0 - abs(snoise(p * 13.0 + 3.0));
  float cracks = pow(r1, 14.0) + pow(r2, 18.0) * 0.35;
  float plates = smoothstep(0.02, 0.12, cellular3(p * 7.0).x);
  float crack = clamp(cracks + (1.0 - plates) * 0.5, 0.0, 1.0);
  float frost = fbm3(p * 20.0) * 0.5 + 0.5;

  float h = -crack * 0.6; // frost stays in colour only: as bump it aliases into speckle
  vec3 nGeo = normalize(vNormal);
  vec3 n = perturbNormal(nGeo, vWorldPos, h * uRadius * 0.004, 1.0);
  vec3 v = normalize(vView);
  vec3 l = sunDir(vWorldPos);

  vec3 ice = mix(vec3(0.62, 0.7, 0.78), vec3(0.8, 0.85, 0.9), frost);
  vec3 albedo = mix(ice, vec3(0.08, 0.2, 0.32), crack);
  vec3 col = shadeSurface(albedo, n, v, l, (1.0 - crack) * 0.9, 140.0);

  // cold subsurface scattering bleeding just past the terminator
  float ndl = dot(nGeo, l);
  float sss = exp(-pow((ndl + 0.05) / 0.12, 2.0));
  col += vec3(0.1, 0.35, 0.55) * sss * 0.12 * uSunIntensity;
  // fresnel sheen
  col += vec3(0.5, 0.75, 0.95) * pow(1.0 - max(dot(nGeo, v), 0.0), 5.0) * 0.12 * max(ndl + 0.2, 0.0);
  gl_FragColor = vec4(col, 1.0);
}
`;
