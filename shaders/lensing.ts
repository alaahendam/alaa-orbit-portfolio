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
  // warp: radial pull + swirl toward screen centre
  if (uWarp > 0.0) {
    vec2 c = uv - 0.5;
    float rr = length(c);
    float ang = uWarp * 2.6 * (1.0 - smoothstep(0.0, 0.75, rr)) + uWarp * 0.4 * sin(uTime * 3.0 + rr * 20.0) * 0.05;
    float s = sin(ang), co = cos(ang);
    c = mat2(co, -s, s, co) * c;
    c *= 1.0 - uWarp * 0.35 * (1.0 - rr);
    uv = c + 0.5;
  }
}

void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor){
  vec3 col = inputColor.rgb;
  // photon-ring brightening near the lens edge
  vec2 d = uv - uCenter;
  d.x *= uAspect;
  float r = length(d);
  float ring = exp(-pow((r - uRadius * 1.25) / (uRadius * 0.08 + 0.0001), 2.0)) * uStrength * 1.6;
  col += vec3(1.0, 0.62, 0.3) * ring;
  // warp tint to signal amber then to white
  col = mix(col, col * vec3(1.25, 0.85, 0.6) + vec3(0.08, 0.03, 0.0), uWarp * 0.6);
  col += vec3(1.0, 0.85, 0.7) * smoothstep(0.75, 1.0, uWarp);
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
      ]),
    });
  }

  uniform<T>(name: string): Uniform<T> {
    return this.uniforms.get(name) as Uniform<T>;
  }
}
