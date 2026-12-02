/** Shared vertex shader: local position, world normal/position, view vector. */
export const surfaceVertex = /* glsl */ `
varying vec3 vPos;
varying vec3 vNormal;
varying vec3 vWorldPos;
varying vec3 vView;
varying vec2 vUv;
void main(){
  vPos = position;
  vUv = uv;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorldPos = wp.xyz;
  vNormal = normalize(mat3(modelMatrix) * normal);
  vView = normalize(cameraPosition - wp.xyz);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

/** The core star sits at the origin, so the light direction is just -worldPos. */
export const starLightGLSL = /* glsl */ `
float starDiffuse(vec3 n, vec3 worldPos){
  vec3 l = normalize(-worldPos);
  return max(dot(n, l), 0.0);
}
`;
