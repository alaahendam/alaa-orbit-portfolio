"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { AdditiveBlending, Color, DoubleSide, Quaternion, Vector3, type Group } from "three";
import { surfaceVertex } from "@/shaders/common";
import { fortressFragment } from "@/shaders/fortress";
import { beamFragment, beamVertex } from "@/shaders/beam";
import { WORLD } from "@/lib/world";
import { palette } from "@/lib/palette";
import { useBeamUniforms, useShaderTime } from "@/hooks/useShaderTime";

const R = 4.6;
const UP = new Vector3(0, 1, 0);
/** Surface sites for the radar arrays (unit directions). */
const SITES = [
  new Vector3(0.2, 1, 0.3),
  new Vector3(-0.9, 0.35, 0.4),
  new Vector3(0.6, -0.2, -0.85),
].map((v) => v.normalize());

function RadarArray({ dir, speed, beam }: { dir: Vector3; speed: number; beam: ReturnType<typeof useBeamUniforms> }) {
  const spin = useRef<Group>(null);
  const quat = useMemo(() => new Quaternion().setFromUnitVectors(UP, dir), [dir]);
  useFrame((_, dt) => {
    if (spin.current) spin.current.rotation.y += dt * speed;
  });
  return (
    <group position={dir.clone().multiplyScalar(R - 0.1)} quaternion={quat}>
      <mesh position={[0, 0.5, 0]}>
        <cylinderGeometry args={[0.12, 0.22, 1, 6]} />
        <meshStandardMaterial color="#2c3037" metalness={0.8} roughness={0.35} />
      </mesh>
      <group ref={spin} position={[0, 1.05, 0]}>
        {/* dish tilted toward the horizon */}
        <group rotation={[0, 0, 1.0]}>
          <mesh>
            <sphereGeometry args={[1.05, 20, 8, 0, Math.PI * 2, 0, 0.85]} />
            <meshStandardMaterial color="#8a8f99" metalness={0.75} roughness={0.3} side={DoubleSide} />
          </mesh>
          <mesh position={[0, 0.55, 0]}>
            <sphereGeometry args={[0.09, 8, 8]} />
            <meshBasicMaterial color={[3, 1.2, 0.3]} toneMapped={false} />
          </mesh>
          {/* sweeping scan cone */}
          <mesh position={[0, 7.5, 0]} rotation={[Math.PI, 0, 0]}>
            <coneGeometry args={[2.6, 14, 24, 1, true]} />
            <shaderMaterial
              vertexShader={beamVertex}
              fragmentShader={beamFragment}
              uniforms={beam}
              transparent
              depthWrite={false}
              blending={AdditiveBlending}
              side={DoubleSide}
            />
          </mesh>
        </group>
      </group>
    </group>
  );
}

/** Air Defense Station — armored moon with rotating radar dishes and scanning beams. */
export function AirDefenseStation() {
  const moon = useRef<Group>(null);
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uSeam: { value: new Color(palette.signal).multiplyScalar(1.2) } }), []);
  const beam = useBeamUniforms(palette.holo, 0.22, 6, 10);
  useShaderTime(uniforms, beam);
  useFrame((_, dt) => {
    if (moon.current) moon.current.rotation.y += dt * 0.05;
  });

  return (
    <group position={WORLD["air-defense"].position} scale={WORLD["air-defense"].size / R}>
      <group ref={moon} rotation={[0.25, 0, 0.12]}>
        <mesh>
          <icosahedronGeometry args={[R, 5]} />
          <shaderMaterial vertexShader={surfaceVertex} fragmentShader={fortressFragment} uniforms={uniforms} />
        </mesh>
        {SITES.map((d, i) => (
          <RadarArray key={i} dir={d} speed={0.6 + i * 0.35} beam={beam} />
        ))}
      </group>
    </group>
  );
}
