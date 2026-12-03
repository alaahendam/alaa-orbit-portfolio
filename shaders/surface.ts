/**
 * Shared building blocks for procedural planet surfaces.
 * - planetVertex: unit-sphere direction in object space + world vectors
 * - cellular3: 3D Worley F1 (craters, ice plates)
 * - bumpToWorld: perturb the sphere normal by a height-field gradient
 */
export const planetVertex = /* glsl */ `
varying vec3 vObj;
varying vec3 vNormal;
varying vec3 vWorldPos;
varying vec3 vView;
void main(){
  vObj = normalize(position);
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorldPos = wp.xyz;
  vNormal = normalize(mat3(modelMatrix) * normal);
  vView = normalize(cameraPosition - wp.xyz);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

export const cellularGLSL = /* glsl */ `
vec3 hash33(vec3 p){
  p = vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6)));
  return fract(sin(p) * 43758.5453123);
}
/** Worley F1 distance and a per-cell random value. */
vec2 cellular3(vec3 p){
  vec3 i = floor(p);
  vec3 f = fract(p);
  float best = 8.0;
  float id = 0.0;
  for (int x = -1; x <= 1; x++)
  for (int y = -1; y <= 1; y++)
  for (int z = -1; z <= 1; z++){
    vec3 g = vec3(float(x), float(y), float(z));
    vec3 o = hash33(i + g);
    vec3 r = g + o - f;
    float d = dot(r, r);
    if (d < best){ best = d; id = o.x; }
  }
  return vec2(sqrt(best), id);
}
`;

/**
 * Given unit position p (object space), its height h0, and heights sampled
 * at p + e*tangentX / tangentY, build a perturbed world-space normal.
 * modelMatrix is declared so the fragment stage can rotate the result.
 */
export const bumpGLSL = /* glsl */ `
uniform mat4 modelMatrix;
void tangentBasis(vec3 n, out vec3 t, out vec3 b){
  vec3 up = abs(n.y) < 0.95 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
  t = normalize(cross(up, n));
  b = cross(n, t);
}
vec3 bumpToWorld(vec3 n, vec3 t, vec3 b, float h0, float hx, float hy, float e, float strength){
  vec3 nObj = normalize(n - strength * ((hx - h0) / e * t + (hy - h0) / e * b));
  return normalize(mat3(modelMatrix) * nObj);
}
`;
