/**
 * Shared physically-motivated lighting for every custom body shader, so all
 * stops read as one world: a single warm star at the origin, a hard terminator,
 * near-black night sides with a faint cold fill, Blinn-Phong specular with
 * Schlick fresnel for oceans/ice.
 *
 * Uniforms expected (see lib/lighting.ts → sunUniforms()):
 *   uSunColor, uSunIntensity, uFillColor
 */
export const lightingGLSL = /* glsl */ `
uniform vec3 uSunColor;
uniform float uSunIntensity;
uniform vec3 uFillColor;

vec3 sunDir(vec3 worldPos){ return normalize(-worldPos); }

/** Lambert with a very slight wrap so the terminator isn't aliased. */
float sunDiffuse(vec3 n, vec3 l){
  float ndl = dot(n, l);
  return clamp((ndl + 0.04) / 1.04, 0.0, 1.0);
}

vec3 shadeSurface(vec3 albedo, vec3 n, vec3 v, vec3 l, float specMask, float shininess){
  float diff = sunDiffuse(n, l);
  vec3 h = normalize(l + v);
  float fres = 0.04 + 0.96 * pow(1.0 - max(dot(h, v), 0.0), 5.0);
  float spec = pow(max(dot(n, h), 0.0), shininess) * specMask * fres * step(0.0, dot(n, l));
  // cold fill from the galaxy, only visible on the night side
  float fill = 0.5 + 0.5 * n.y;
  return albedo * uSunColor * uSunIntensity * diff
       + uSunColor * uSunIntensity * spec * (shininess * 0.04)
       + albedo * uFillColor * fill;
}
`;
