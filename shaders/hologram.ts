/**
 * Hologram panel: instrument frame with corner ticks, rolling scanlines,
 * flicker and horizontal tear "glitch" bands. uCorrupt pushes the panel toward
 * a burnt, torn look for fragments that are still encrypted.
 */
export const hologramVertex = /* glsl */ `
uniform float uTime;
uniform float uCorrupt;
varying vec2 vUv;
void main(){
  vUv = uv;
  vec3 p = position;
  // occasional horizontal tear
  float band = step(0.93, fract(sin(floor(uv.y * 14.0) * 91.7 + floor(uTime * 9.0)) * 4375.85));
  p.x += band * (0.05 + uCorrupt * 0.3) * sin(uTime * 40.0);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}
`;

export const hologramFragment = /* glsl */ `
uniform float uTime;
uniform float uOpacity;
uniform float uCorrupt;
uniform vec3 uColor;
uniform vec3 uCorruptColor;
uniform vec2 uAspect; // panel width/height in world units
varying vec2 vUv;

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

void main(){
  vec2 px = vUv * uAspect;
  // border + corner ticks
  float bx = min(px.x, uAspect.x - px.x);
  float by = min(px.y, uAspect.y - px.y);
  float border = 1.0 - smoothstep(0.0, 0.04, min(bx, by));
  float corner = (1.0 - smoothstep(0.0, 0.08, min(bx, by))) * step(min(bx, by), 0.08)
               * step(max(bx, by), 0.6);
  // rolling scanlines
  float scan = 0.6 + 0.4 * sin(vUv.y * 120.0 - uTime * 6.0);
  float roll = smoothstep(0.0, 0.04, abs(fract(vUv.y - uTime * 0.25) - 0.5) - 0.46);
  float flicker = 0.88 + 0.12 * sin(uTime * 23.0) * sin(uTime * 7.0);
  float noise = hash(floor(px * 40.0) + floor(uTime * 12.0));
  vec3 col = mix(uColor, uCorruptColor, uCorrupt);
  float fill = 0.10 * scan + 0.08 * roll + noise * 0.05 * (0.3 + uCorrupt);
  float a = (fill + border * 0.9 + corner * 1.2) * flicker * uOpacity;
  // dropouts when corrupted
  a *= 1.0 - uCorrupt * step(0.82, hash(vec2(floor(vUv.y * 20.0), floor(uTime * 6.0)))) * 0.8;
  gl_FragColor = vec4(col * a * 1.6, a);
}
`;

/** Progress arc ring used around a target while scanning. */
export const scanRingFragment = /* glsl */ `
uniform float uProgress;
uniform float uTime;
uniform vec3 uColor;
varying vec2 vUv;
void main(){
  vec2 c = vUv - 0.5;
  float r = length(c) * 2.0;
  float ang = atan(c.x, c.y) / 6.28318 + 0.5;
  float ring = smoothstep(0.035, 0.0, abs(r - 0.92));
  float track = ring * 0.25;
  float fillArc = ring * step(ang, uProgress);
  float ticks = smoothstep(0.02, 0.0, abs(r - 0.82)) * step(0.5, fract(ang * 48.0)) * 0.5;
  float spin = smoothstep(0.03, 0.0, abs(r - 0.98)) * step(0.85, fract(ang * 3.0 - uTime * 0.6));
  float a = track * 0.35 + fillArc * 1.4 + ticks * 0.3 + spin * 0.4;
  gl_FragColor = vec4(uColor * a * 1.8, a);
}
`;
