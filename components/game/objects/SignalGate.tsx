"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Billboard } from "@react-three/drei";
import { AdditiveBlending, DoubleSide, type Group } from "three";
import { diskFragment, diskVertex, photonRingFragment } from "@/shaders/blackhole";
import { beamFragment, beamVertex } from "@/shaders/beam";
import { surfaceVertex } from "@/shaders/common";
import { GATE_HORIZON, WORLD } from "@/lib/world";
import { palette } from "@/lib/palette";
import { useBeamUniforms, useShaderTime } from "@/hooks/useShaderTime";
import { isGateOpen, useGame } from "@/store/game";

const INNER = GATE_HORIZON * 1.2;
const OUTER = GATE_HORIZON * 4.4;

/**
 * The Signal Gate — a black hole. Dormant (dim ember disk) until enough of the
 * signal is decoded, then it blazes open. Lensing is done in post (Effects).
 */
export function SignalGate() {
  const jets = useRef<Group>(null);
  const disk = useMemo(
    () => ({ uTime: { value: 0 }, uInner: { value: INNER }, uOuter: { value: OUTER }, uOpen: { value: 0 } }),
    [],
  );
  const ring = useMemo(() => ({ uTime: { value: 0 }, uOpen: { value: 0 } }), []);
  const jet = useBeamUniforms(palette.holo, 0.55, 10, 30);
  useShaderTime(disk, ring, jet);

  useFrame((_, dt) => {
    const target = isGateOpen(useGame.getState().decoded.length) ? 1 : 0;
    const v = disk.uOpen.value + (target - disk.uOpen.value) * (1 - Math.exp(-1.2 * dt));
    disk.uOpen.value = v;
    ring.uOpen.value = v;
    if (jets.current) {
      jets.current.visible = v > 0.05;
      const k = GATE_HORIZON / 6;
      jets.current.scale.set(k, v * k, k);
    }
  });

  return (
    <group position={WORLD.gate.position}>
      <mesh>
        <sphereGeometry args={[GATE_HORIZON, 48, 48]} />
        <meshBasicMaterial color="black" />
      </mesh>
      <group rotation={[1.25, 0.2, 0.15]}>
        <mesh>
          <ringGeometry args={[INNER, OUTER, 192, 6]} />
          <shaderMaterial
            vertexShader={diskVertex}
            fragmentShader={diskFragment}
            uniforms={disk}
            transparent
            depthWrite={false}
            side={DoubleSide}
            blending={AdditiveBlending}
          />
        </mesh>
        {/* polar jets once the gate is open */}
        <group ref={jets} rotation={[Math.PI / 2, 0, 0]}>
          {[1, -1].map((s) => (
            <mesh key={s} position={[0, s * 34, 0]}>
              <cylinderGeometry args={[0.25, 1.6, 60, 12, 1, true]} />
              <shaderMaterial
                vertexShader={beamVertex}
                fragmentShader={beamFragment}
                uniforms={jet}
                transparent
                depthWrite={false}
                blending={AdditiveBlending}
                side={DoubleSide}
              />
            </mesh>
          ))}
        </group>
      </group>
      <Billboard>
        <mesh>
          <planeGeometry args={[GATE_HORIZON * 2.6, GATE_HORIZON * 2.6]} />
          <shaderMaterial
            vertexShader={surfaceVertex}
            fragmentShader={photonRingFragment}
            uniforms={ring}
            transparent
            depthWrite={false}
            blending={AdditiveBlending}
          />
        </mesh>
      </Billboard>
    </group>
  );
}
