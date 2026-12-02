import { noiseGLSL } from "./noise";

/**
 * Inside-out sphere: ink-black void with a faint rust "dust lane" and a few
 * far, cold cyan wisps. Deliberately low contrast so objects carry the frame.
 */
export const skyboxVertex = /* glsl */ `
varying vec3 vDir;
void main(){
  vDir = normalize(position);
  vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_Position = p.xyww;
}
`;

export const skyboxFragment = /* glsl */ `
${noiseGLSL}
uniform float uTime;
uniform vec3 uInk;
uniform vec3 uRust;
uniform vec3 uHolo;
varying vec3 vDir;

void main(){
  vec3 d = normalize(vDir);
  // tilted galactic band
  float band = 1.0 - abs(dot(d, normalize(vec3(0.25, 1.0, 0.18))));
  band = pow(band, 6.0);
  float n = fbm3(d * 3.2 + vec3(0.0, 0.0, uTime * 0.003));
  float lane = smoothstep(0.0, 1.0, band * (0.55 + 0.6 * n));
  float dark = smoothstep(0.15, 0.6, fbm3(d * 7.0 + 11.0));
  vec3 col = uInk;
  col += uRust * lane * 0.16 * (1.0 - dark * 0.7);
  // cold wisps, rare
  float w = smoothstep(0.35, 0.9, fbm3(d * 2.1 - 4.0));
  col += uHolo * w * 0.018;
  gl_FragColor = vec4(col, 1.0);
}
`;

export const starsVertex = /* glsl */ `
attribute float aSize;
attribute float aSeed;
attribute vec3 aColor;
uniform float uTime;
uniform float uPixelRatio;
varying vec3 vColor;
varying float vTwinkle;
void main(){
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  vTwinkle = 0.65 + 0.35 * sin(uTime * (0.6 + aSeed * 2.4) + aSeed * 40.0);
  vColor = aColor;
  gl_PointSize = aSize * uPixelRatio;
}
`;

export const starsFragment = /* glsl */ `
varying vec3 vColor;
varying float vTwinkle;
void main(){
  vec2 c = gl_PointCoord - 0.5;
  float d = length(c);
  float core = smoothstep(0.5, 0.0, d);
  float glint = smoothstep(0.06, 0.0, abs(c.x)) * smoothstep(0.5, 0.0, abs(c.y))
              + smoothstep(0.06, 0.0, abs(c.y)) * smoothstep(0.5, 0.0, abs(c.x));
  float a = pow(core, 3.0) + glint * 0.25;
  if (a < 0.01) discard;
  gl_FragColor = vec4(vColor * vTwinkle, a);
}
`;
