/**
 * Energy beam for cylinders/cones (uv.y runs along the length): travelling
 * pulses, soft ends. Used by radar sweeps, team links, data links, scanner.
 */
export const beamVertex = /* glsl */ `
varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vView;
void main(){
  vUv = uv;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vNormal = normalize(mat3(modelMatrix) * normal);
  vView = normalize(cameraPosition - wp.xyz);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

export const beamFragment = /* glsl */ `
uniform vec3 uColor;
uniform float uTime;
uniform float uSpeed;
uniform float uOpacity;
uniform float uBands;
varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vView;
void main(){
  float bands = 0.55 + 0.45 * sin(vUv.y * uBands - uTime * uSpeed);
  float ends = smoothstep(0.0, 0.12, vUv.y) * smoothstep(1.0, 0.88, vUv.y);
  float edge = 1.0 - abs(dot(normalize(vNormal), normalize(vView)));
  float a = uOpacity * bands * ends * (0.35 + 0.65 * (1.0 - edge * 0.6));
  gl_FragColor = vec4(uColor * a, a);
}
`;
