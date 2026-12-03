import { Uniform, Vector2 } from "three";
import { BlendFunction, Effect } from "postprocessing";

/**
 * Screen-space gravitational lensing around the Signal Gate, plus a full-screen
 * swirl used by the warp sequence. Implemented as a UV-transforming effect so it
 * bends the already-rendered scene (stars, disk, objects behind the hole).
 */
const fragment = /* glsl */ `
uniform vec2 uCenter;
uniform float uRadius;
uniform float uStrength;
uniform float uAspect;
uniform float uWarp;
uniform float uTime;
uniform float uRing; // 1 = add a cheap photon ring (low tier); 0 = the ray march draws the real one

void mainUv(inout vec2 uv){
  // local lensing
  vec2 d = uv - uCenter;
  d.x *= uAspect;
  float r = length(d);
  if (uStrength > 0.0 && r > 0.0001) {
    float rs = uRadius;
    float bend = uStrength * rs * rs / r;
    bend = min(bend, r * 0.95);
    vec2 dir = d / r;
    vec2 off = dir * bend;
    off.x /= uAspect;
    uv -= off;
  }
  // warp: frame-dragging swirl around the hole (falls off with distance)
  if (uWarp > 0.0) {
    vec2 c = uv - uCenter;
    c.x *= uAspect;
    float rr = length(c);
    float ang = uWarp * uWarp * 3.5 / (1.0 + rr * 4.0) + uTime * uWarp * 0.6;
    float s = sin(ang), co = cos(ang);
    c = mat2(co, -s, s, co) * c;
    c.x /= uAspect;
    uv = c + uCenter;
  }
}

void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor){
  vec3 col = inputColor.rgb;
  // photon-ring brightening near the lens edge
  vec2 d = uv - uCenter;
  d.x *= uAspect;
  float r = length(d);
  float ring = exp(-pow((r - uRadius * 1.25) / (uRadius * 0.08 + 0.0001), 2.0)) * uStrength * 0.5 * uRing;
  col += vec3(1.0, 0.62, 0.3) * ring;
  // warp: warm the image, then white-out at the very end
  col = mix(col, col * vec3(1.3, 0.9, 0.65), uWarp * 0.5);
  col += vec3(1.0, 0.85, 0.7) * smoothstep(0.85, 1.0, uWarp);
  outputColor = vec4(col, inputColor.a);
}
`;

export class LensingEffect extends Effect {
  constructor() {
    super("LensingEffect", fragment, {
      blendFunction: BlendFunction.NORMAL,
      uniforms: new Map<string, Uniform>([
        ["uCenter", new Uniform(new Vector2(0.5, 0.5))],
        ["uRadius", new Uniform(0.05)],
        ["uStrength", new Uniform(0)],
        ["uAspect", new Uniform(1)],
        ["uWarp", new Uniform(0)],
        ["uTime", new Uniform(0)],
        ["uRing", new Uniform(1)],
      ]),
    });
  }

  uniform<T>(name: string): Uniform<T> {
    return this.uniforms.get(name) as Uniform<T>;
  }
}
