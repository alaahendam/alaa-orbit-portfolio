import { Uniform, Vector2 } from "three";
import { BlendFunction, Effect } from "postprocessing";

/**
 * Anamorphic lens flare from the star only (added in HDR, before tone
 * mapping): a thin horizontal streak with cool edges, a soft halo, and a few
 * faint ghosts along the line through the screen centre. uVisible folds in
 * on-screen fade and occlusion by bodies (computed on the CPU).
 */
const fragment = /* glsl */ `
uniform vec2 uPos;      // star in uv space
uniform float uVisible; // 0..1
uniform float uAspect;
uniform float uGhosts;  // 0 on low tier

float ghost(vec2 uv, vec2 c, float r){
  vec2 d = uv - c; d.x *= uAspect;
  float l = length(d);
  return smoothstep(r, r * 0.6, l) * smoothstep(0.0, r * 0.5, l) * 0.6 + smoothstep(r * 0.7, 0.0, l) * 0.15;
}

void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor){
  if (uVisible <= 0.001) { outputColor = inputColor; return; }
  vec2 d = uv - uPos;
  d.x *= uAspect;
  // anamorphic streak: long and thin, warm core with cooler tails
  float streak = exp(-abs(d.y) * 220.0) * exp(-abs(d.x) * 2.6);
  vec3 streakCol = mix(vec3(1.0, 0.82, 0.6), vec3(0.55, 0.7, 1.0), smoothstep(0.0, 0.6, abs(d.x)));
  // halo
  float r = length(d);
  float halo = exp(-r * 9.0) * 0.35 + exp(-pow((r - 0.22) / 0.015, 2.0)) * 0.05;
  vec3 col = streakCol * streak * 0.9 + vec3(1.0, 0.85, 0.7) * halo;
  // ghosts mirrored through the centre
  if (uGhosts > 0.5) {
    vec2 axis = vec2(0.5) - uPos;
    col += vec3(1.0, 0.6, 0.35) * ghost(uv, uPos + axis * 0.6, 0.035) * 0.16;
    col += vec3(0.45, 0.75, 1.0) * ghost(uv, uPos + axis * 1.25, 0.06) * 0.09;
    col += vec3(0.9, 0.9, 0.7) * ghost(uv, uPos + axis * 1.7, 0.02) * 0.2;
  }
  outputColor = vec4(inputColor.rgb + col * uVisible, inputColor.a);
}
`;

export class LensFlareEffect extends Effect {
  constructor() {
    super("LensFlareEffect", fragment, {
      blendFunction: BlendFunction.NORMAL,
      uniforms: new Map<string, Uniform>([
        ["uPos", new Uniform(new Vector2(0.5, 0.5))],
        ["uVisible", new Uniform(0)],
        ["uAspect", new Uniform(1)],
        ["uGhosts", new Uniform(1)],
      ]),
    });
  }

  uniform<T>(name: string): Uniform<T> {
    return this.uniforms.get(name) as Uniform<T>;
  }
}
