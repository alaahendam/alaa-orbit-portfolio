"use client";

import { useEffect } from "react";
import { useThree } from "@react-three/fiber";
import {
  BackSide,
  Color,
  CubeCamera,
  HalfFloatType,
  Mesh,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  WebGLCubeRenderTarget,
} from "three";
import { skyboxFragment, skyboxVertex } from "@/shaders/skybox";
import { palette } from "@/lib/palette";
import { useGame } from "@/store/game";

/**
 * The nebula-dust skybox is procedural (fbm noise) but static, so instead of
 * paying ~9 noise evaluations per pixel every frame we render it ONCE into a
 * cubemap and use that as the scene background.
 */
export function Skybox() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const low = useGame((s) => s.quality === "low");

  useEffect(() => {
    const size = low ? 512 : 1024;
    const target = new WebGLCubeRenderTarget(size, { type: HalfFloatType });
    const bakeScene = new Scene();
    const geometry = new SphereGeometry(100, 48, 24);
    const material = new ShaderMaterial({
      vertexShader: skyboxVertex,
      fragmentShader: skyboxFragment,
      uniforms: {
        uTime: { value: 0 },
        uInk: { value: new Color(palette.ink) },
        uRust: { value: new Color("#8a3a16") },
        uHolo: { value: new Color(palette.holo) },
      },
      side: BackSide,
      depthWrite: false,
    });
    bakeScene.add(new Mesh(geometry, material));
    const cubeCamera = new CubeCamera(1, 1000, target);
    cubeCamera.update(gl, bakeScene);
    scene.background = target.texture;
    // the same sky is what metal and crystal reflect
    scene.environment = target.texture;
    scene.environmentIntensity = 1;
    geometry.dispose();
    material.dispose();
    return () => {
      if (scene.background === target.texture) scene.background = null;
      if (scene.environment === target.texture) scene.environment = null;
      target.dispose();
    };
  }, [gl, scene, low]);

  return null;
}
