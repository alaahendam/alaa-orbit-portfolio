import { lightingGLSL } from "./lighting";
import { ringDensityGLSL } from "./planet";

/**
 * Planetary ring: banded density with a division, lit from either face,
 * strong forward scattering when backlit by the star, and the planet's shadow
 * falling across it.
 */
export const ringVertex = /* glsl */ `
varying vec3 vLocal;
varying vec3 vWorldPos;
void main(){
  vLocal = position;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorldPos = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

export const ringFragment = /* glsl */ `
${lightingGLSL}
${ringDensityGLSL}
uniform float uInner;
uniform float uOuter;
uniform vec3 uCenter;
uniform float uPlanetR;
uniform vec3 uRingNormal;
varying vec3 vLocal;
varying vec3 vWorldPos;

void main(){
  float r = length(vLocal.xy);
  float t = (r - uInner) / (uOuter - uInner);
  float d = ringDensity(t);
  if (d < 0.01) discard;
  vec3 l = sunDir(vWorldPos);
  vec3 viewDir = normalize(vWorldPos - cameraPosition);

  // planet shadow: does the ray toward the star hit the planet sphere?
  vec3 oc = vWorldPos - uCenter;
  float b = dot(oc, l);
  float c = dot(oc, oc) - uPlanetR * uPlanetR;
  float shadow = (b < 0.0 && b * b - c > 0.0) ? 1.0 : 0.0;

  float lit = 0.2 + 0.4 * abs(dot(uRingNormal, l));            // thin sheet: both faces light
  float forward = pow(max(dot(viewDir, l), 0.0), 6.0) * 2.0;    // backlit glow
  vec3 dust = mix(vec3(0.42, 0.38, 0.33), vec3(0.55, 0.5, 0.43), fract(t * 7.0));
  vec3 col = dust * uSunColor * uSunIntensity * (lit + forward) * (1.0 - shadow * 0.94);
  col += dust * uFillColor * 0.5;
  float a = d * 0.6;
  gl_FragColor = vec4(col * a, a);
}
`;
