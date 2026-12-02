import { starLightGLSL } from "./common";

/**
 * Faceted crystal: flat normals from screen-space derivatives, cold cyan
 * fresnel, per-facet sparkle and a warm core seen through thin edges.
 */
export const crystalFragment = /* glsl */ `
${starLightGLSL}
uniform float uTime;
uniform float uGlow;
varying vec3 vWorldPos;
varying vec3 vView;

float hash3(vec3 p){ return fract(sin(dot(p, vec3(17.1, 113.7, 271.3))) * 43758.5453); }

void main(){
  vec3 n = normalize(cross(dFdx(vWorldPos), dFdy(vWorldPos)));
  vec3 v = normalize(vView);
  if (dot(n, v) < 0.0) n = -n;
  float facing = max(dot(n, v), 0.0);
  float fres = pow(1.0 - facing, 3.2);
  float diff = starDiffuse(n, vWorldPos);
  float facet = hash3(floor(n * 6.0));
  float sparkle = pow(max(sin(uTime * 2.0 + facet * 40.0), 0.0), 12.0);
  vec3 deep = vec3(0.008, 0.045, 0.06);
  vec3 cyan = vec3(0.49, 0.96, 1.0);
  vec3 col = deep + deep * facet * 3.0;
  col += cyan * fres * (0.45 + uGlow * 0.5);
  col += cyan * diff * 0.16 * (0.5 + facet);
  col += vec3(1.0, 0.55, 0.2) * pow(facing, 6.0) * 0.18 * uGlow;
  col += vec3(1.0) * sparkle * 0.9;
  gl_FragColor = vec4(col, 1.0);
}
`;
