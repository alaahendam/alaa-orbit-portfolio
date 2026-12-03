"use client";

import { SharedShaderMaterial } from "@/components/game/SharedShaderMaterial";
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { AdditiveBlending, Color, Quaternion, Vector3, type Group, type Mesh } from "three";
import { scanRingFragment } from "@/shaders/hologram";
import { beamFragment, beamVertex } from "@/shaders/beam";
import { surfaceVertex } from "@/shaders/common";
import { runtime } from "@/lib/runtime";
import { WORLD } from "@/lib/world";
import { palette } from "@/lib/palette";
import { useBeamUniforms, useShaderTime } from "@/hooks/useShaderTime";
import { useGame } from "@/store/game";

const UP = new Vector3(0, 1, 0);
const target = new Vector3();
const dir = new Vector3();
const q = new Quaternion();

/** Scanner visuals: progress ring around the target + beam from the ship. */
export function ScanFx() {
  const ring = useRef<Group>(null);
  const beam = useRef<Mesh>(null);
  const ringU = useMemo(
    () => ({ uTime: { value: 0 }, uProgress: { value: 0 }, uColor: { value: new Color(palette.holo).multiplyScalar(0.28) } }),
    [],
  );
  const beamU = useBeamUniforms(palette.holo, 0.9, 14, 40);
  useShaderTime(ringU, beamU);

  useFrame(({ camera }) => {
    const id = runtime.scan.target;
    const p = runtime.scan.progress;
    if (!ring.current || !beam.current) return;
    ring.current.visible = id !== null && useGame.getState().travelTarget === null;
    beam.current.visible = id !== null && p > 0.01;
    if (!id) return;
    const body = WORLD[id];
    target.set(...body.position);
    const size = body.size * 2.6;
    ring.current.position.copy(target);
    ring.current.quaternion.copy(camera.quaternion);
    ring.current.scale.setScalar(size * (1 + (1 - p) * 0.08));
    ringU.uProgress.value = p;

    // beam from ship nose to target surface
    const from = runtime.ship.position;
    dir.subVectors(target, from);
    const len = Math.max(dir.length() - Math.max(body.radius, body.size * 0.3), 0.1);
    dir.normalize();
    beam.current.position.copy(from).addScaledVector(dir, len / 2);
    q.setFromUnitVectors(UP, dir);
    beam.current.quaternion.copy(q);
    beam.current.scale.set(1 + p, len, 1 + p);
  });

  return (
    <>
      <group ref={ring} visible={false}>
        <mesh>
          <planeGeometry args={[1, 1]} />
          <SharedShaderMaterial
            vertexShader={surfaceVertex}
            fragmentShader={scanRingFragment}
            uniforms={ringU}
            transparent
            depthWrite={false}
            depthTest={false}
            blending={AdditiveBlending}
          />
        </mesh>
      </group>
      <mesh ref={beam} visible={false}>
        <cylinderGeometry args={[0.05, 0.12, 1, 8, 1, true]} />
        <SharedShaderMaterial
          vertexShader={beamVertex}
          fragmentShader={beamFragment}
          uniforms={beamU}
          transparent
          depthWrite={false}
          blending={AdditiveBlending}
        />
      </mesh>
    </>
  );
}
