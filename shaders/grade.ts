import { Uniform, Vector3 } from "three";
import { BlendFunction, Effect } from "postprocessing";

/**
 * Exposure, applied in linear HDR *before* tone mapping. Driven every frame
 * by a simple eye-adaptation model (darker when the star is in view).
 */
export class ExposureEffect extends Effect {
  constructor() {
    super(
      "ExposureEffect",
      /* glsl */ `
      uniform float uExposure;
      void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor){
        outputColor = vec4(inputColor.rgb * uExposure, inputColor.a);
      }`,
      { blendFunction: BlendFunction.NORMAL, uniforms: new Map([["uExposure", new Uniform(1)]]) },
    );
  }

  set exposure(v: number) {
    (this.uniforms.get("uExposure") as Uniform<number>).value = v;
  }

  get exposure(): number {
    return (this.uniforms.get("uExposure") as Uniform<number>).value;
  }
}

/**
 * Film grade, applied *after* ACES: deep blacks, desaturated midtones, cold
 * shadows and warm highlights (split toning). Subtle on purpose.
 */
export class GradeEffect extends Effect {
  constructor() {
    super(
      "GradeEffect",
      /* glsl */ `
      uniform float uSaturation;
      uniform float uLift;
      uniform vec3 uShadowTint;
      uniform vec3 uHighlightTint;
      void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor){
        vec3 c = inputColor.rgb;
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        // midtones lose saturation, shadows and highlights keep theirs
        float mid = 1.0 - abs(clamp(l * 2.2, 0.0, 2.0) - 1.0);
        c = mix(vec3(l), c, mix(1.0, uSaturation, mid));
        // split toning
        c *= mix(uShadowTint, uHighlightTint, smoothstep(0.02, 0.55, l));
        // crush the toe a little for deep, inky blacks
        c = max(c - uLift, 0.0) / (1.0 - uLift);
        outputColor = vec4(c, inputColor.a);
      }`,
      {
        blendFunction: BlendFunction.NORMAL,
        uniforms: new Map<string, Uniform>([
          ["uSaturation", new Uniform(0.78)],
          ["uLift", new Uniform(0.012)],
          ["uShadowTint", new Uniform(new Vector3(0.9, 0.97, 1.1))],
          ["uHighlightTint", new Uniform(new Vector3(1.06, 1.0, 0.9))],
        ]),
      },
    );
  }
}
