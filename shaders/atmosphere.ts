import { lightingGLSL } from "./lighting";

/**
 * Cheap single-scattering look for a thin atmosphere shell (FrontSide,
 * additive, ~1.03–1.08× the planet radius):
 *  - limb glow only on the day side, bleeding a little past the terminator
 *  - a warm-shifted sunset band right at the terminator
 *  - Mie-style forward scattering when the planet is backlit by the star
 */
export const atmosphereVertex = /* glsl */ `
varying vec3 vNormal;
varying vec3 vWorldPos;
varying vec3 vView;
void main(){
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorldPos = wp.xyz;
  vNormal = normalize(mat3(modelMatrix) * normal);
  vView = normalize(cameraPosition - wp.xyz);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

export const atmosphereFragment = /* glsl */ `
${lightingGLSL}
uniform vec3 uRayleigh;
uniform float uDensity;
varying vec3 vNormal;
varying vec3 vWorldPos;
varying vec3 vView;
void main(){
  vec3 n = normalize(vNormal);
  vec3 v = normalize(vView);
  vec3 l = sunDir(vWorldPos);
  float facing = max(dot(n, v), 0.0);
  // optical depth grows toward the limb; fade at the very edge of the shell
  float limb = pow(1.0 - facing, 2.6) * smoothstep(0.0, 0.12, facing);
  float ndl = dot(n, l);
  float day = smoothstep(-0.22, 0.35, ndl);
  float sunset = exp(-pow(ndl / 0.12, 2.0));
  float mie = pow(max(dot(-v, l), 0.0), 10.0);
  vec3 sky = uRayleigh * day + vec3(1.0, 0.55, 0.3) * sunset * 0.45 * day;
  vec3 col = (sky * limb * 1.7 + uRayleigh * mie * limb * 2.5) * uSunColor * uSunIntensity * uDensity;
  gl_FragColor = vec4(col, 1.0);
}
`;
