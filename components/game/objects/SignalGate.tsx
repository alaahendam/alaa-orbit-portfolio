"use client";

import { SharedShaderMaterial } from "@/components/game/SharedShaderMaterial";
import { useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { Billboard } from "@react-three/drei";
import { AdditiveBlending, BackSide, DoubleSide, Euler, Matrix3, Matrix4, Vector3 } from "three";
import {
  bhRaymarchFragment,
  bhRaymarchVertex,
  diskFragment,
  diskVertex,
  photonRingFragment,
} from "@/shaders/blackhole";
import { surfaceVertex } from "@/shaders/common";
import { GATE_HORIZON, WORLD } from "@/lib/world";
import { useShaderTime } from "@/hooks/useShaderTime";
import { isGateOpen, useGame } from "@/store/game";

// nearly edge-on to the usual approach (from +Z), seen slightly from above:
// the far side of the disk is lensed up over the hole and down beneath it
const TILT = new Euler(0.1, 0.3, 0.07);
const CENTER = new Vector3(...WORLD.gate.position);
// disk geometry in Schwarzschild radii (horizon = 1)
const INNER = 2.6;
const OUTER = 6.2;
const BOUND = 7.2;
const DEFINES_MEDIUM = { STEPS: 56 };
const DEFINES_HIGH = { STEPS: 110 };

/** world → disk-local rotation (disk lies in local XZ, normal +Y) */
const TO_LOCAL = new Matrix3().setFromMatrix4(new Matrix4().makeRotationFromEuler(TILT)).transpose();

/**
 * The Signal Gate — a black hole. Dormant (a dim ember disk) until enough of
 * the signal is decoded, then it blazes open. Medium/High: ray-marched
 * geodesics (thin Doppler-beamed disk wrapping over and under the hole,
 * photon ring, true darkness). Low: a cheaper geometry disk + photon ring
 * sprite. The surrounding starfield is lensed in post (Effects).
 */
export function SignalGate() {
  const quality = useGame((s) => s.quality);

  const raymarch = useMemo(
    () => ({
      uCenter: { value: CENTER },
      uRs: { value: GATE_HORIZON },
      uToLocal: { value: TO_LOCAL },
      uTime: { value: 0 },
      uOpen: { value: 0 },
      uInner: { value: INNER },
      uOuter: { value: OUTER },
      uBound: { value: BOUND },
    }),
    [],
  );
  const disk = useMemo(
    () => ({
      uTime: { value: 0 },
      uInner: { value: GATE_HORIZON * INNER },
      uOuter: { value: GATE_HORIZON * OUTER },
      uOpen: { value: 0 },
    }),
    [],
  );
  const ring = useMemo(() => ({ uTime: { value: 0 }, uOpen: { value: 0 } }), []);
  useShaderTime(raymarch, disk, ring);

  useFrame((_, dt) => {
    const target = isGateOpen(useGame.getState().decoded.length) ? 1 : 0;
    const v = raymarch.uOpen.value + (target - raymarch.uOpen.value) * (1 - Math.exp(-0.8 * dt));
    raymarch.uOpen.value = v;
    disk.uOpen.value = v;
    ring.uOpen.value = v;
  });

  if (quality !== "low") {
    return (
      <mesh position={CENTER} scale={GATE_HORIZON * BOUND} renderOrder={2}>
        <sphereGeometry args={[1, 48, 32]} />
        <SharedShaderMaterial
          key={quality}
          vertexShader={bhRaymarchVertex}
          fragmentShader={bhRaymarchFragment}
          defines={quality === "high" ? DEFINES_HIGH : DEFINES_MEDIUM}
          uniforms={raymarch}
          side={BackSide}
          transparent
          premultipliedAlpha
          depthWrite={false}
        />
      </mesh>
    );
  }

  return (
    <group position={CENTER}>
      <mesh>
        <sphereGeometry args={[GATE_HORIZON, 48, 48]} />
        <meshBasicMaterial color="black" />
      </mesh>
      <group rotation={TILT}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[GATE_HORIZON * INNER, GATE_HORIZON * OUTER, 192, 6]} />
          <SharedShaderMaterial
            vertexShader={diskVertex}
            fragmentShader={diskFragment}
            uniforms={disk}
            transparent
            depthWrite={false}
            side={DoubleSide}
            blending={AdditiveBlending}
          />
        </mesh>
      </group>
      <Billboard>
        <mesh>
          <planeGeometry args={[GATE_HORIZON * 2.6, GATE_HORIZON * 2.6]} />
          <SharedShaderMaterial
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
