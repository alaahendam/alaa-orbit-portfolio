"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { DoubleSide, type Group, type MeshBasicMaterial } from "three";
import { WORLD } from "@/lib/world";
import { palette } from "@/lib/palette";
import { useShaderTime } from "@/hooks/useShaderTime";

const panelVertex = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;
/** Solar panel: cyan cell grid, some cells dead, a crack of flicker. */
const panelFragment = /* glsl */ `
uniform float uTime;
uniform float uSeed;
varying vec2 vUv;
float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1)) + uSeed) * 43758.5); }
void main(){
  vec2 g = vUv * vec2(8.0, 3.0);
  vec2 cell = floor(g);
  vec2 f = fract(g);
  float line = 1.0 - smoothstep(0.0, 0.06, min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y)));
  float dead = step(0.72, h(cell));
  float flick = step(0.5, fract(sin(uTime * 13.0 + h(cell) * 50.0)));
  vec3 base = mix(vec3(0.02, 0.06, 0.09), vec3(0.01), dead);
  vec3 col = base + vec3(0.49, 0.96, 1.0) * line * (dead > 0.5 ? 0.05 * flick : 0.45);
  gl_FragColor = vec4(col, 1.0);
}
`;

/** Derelict Satellite — tumbling, half-dead, still broadcasting its credentials. */
export function DerelictSatellite() {
  const tumble = useRef<Group>(null);
  const beacon = useRef<MeshBasicMaterial>(null);
  const a = useMemo(() => ({ uTime: { value: 0 }, uSeed: { value: 1.3 } }), []);
  const b = useMemo(() => ({ uTime: { value: 0 }, uSeed: { value: 7.9 } }), []);
  useShaderTime(a, b);

  useFrame(({ clock }, dt) => {
    if (tumble.current) {
      tumble.current.rotation.x += dt * 0.11;
      tumble.current.rotation.y += dt * 0.07;
      tumble.current.rotation.z += dt * 0.04;
    }
    if (beacon.current) {
      const on = Math.sin(clock.elapsedTime * 3) > 0.6;
      beacon.current.color.setRGB(on ? 4 : 0.2, on ? 1.4 : 0.05, on ? 0.3 : 0.02);
    }
  });

  return (
    <group position={WORLD.certifications.position} scale={WORLD.certifications.size / 4}>
      <group ref={tumble}>
        {/* bus */}
        <mesh>
          <boxGeometry args={[1.6, 1.3, 2.4]} />
          <meshStandardMaterial color="#5b544a" metalness={0.6} roughness={0.7} flatShading />
        </mesh>
        <mesh position={[0, 0, 1.3]}>
          <boxGeometry args={[1.2, 1, 0.3]} />
          <meshStandardMaterial color="#b08a4a" metalness={0.9} roughness={0.35} />
        </mesh>
        {/* intact panel arm */}
        <mesh position={[-1.4, 0, 0]}>
          <boxGeometry args={[1.2, 0.08, 0.08]} />
          <meshStandardMaterial color="#777" metalness={0.8} />
        </mesh>
        <mesh position={[-3.7, 0, 0]} rotation={[-Math.PI / 2, 0, 0.1]}>
          <planeGeometry args={[3.6, 1.5]} />
          <shaderMaterial vertexShader={panelVertex} fragmentShader={panelFragment} uniforms={a} side={DoubleSide} />
        </mesh>
        {/* broken arm — panel snapped and hanging askew */}
        <mesh position={[1.2, 0, 0]} rotation={[0, 0, -0.3]}>
          <boxGeometry args={[0.8, 0.08, 0.08]} />
          <meshStandardMaterial color="#777" metalness={0.8} />
        </mesh>
        <mesh position={[2.9, -1.1, 0.4]} rotation={[-1.1, 0.5, -0.7]}>
          <planeGeometry args={[2.6, 1.5]} />
          <shaderMaterial vertexShader={panelVertex} fragmentShader={panelFragment} uniforms={b} side={DoubleSide} />
        </mesh>
        {/* dish + antenna */}
        <mesh position={[0, 1.1, -0.6]} rotation={[-0.6, 0, 0]}>
          <sphereGeometry args={[0.8, 16, 6, 0, Math.PI * 2, 0, 0.9]} />
          <meshStandardMaterial color="#9a9488" metalness={0.7} roughness={0.4} side={DoubleSide} />
        </mesh>
        <mesh position={[0.4, 1.6, 0.6]} rotation={[0.2, 0, -0.4]}>
          <cylinderGeometry args={[0.02, 0.02, 2.2, 4]} />
          <meshStandardMaterial color="#bbb" />
        </mesh>
        <mesh position={[0.85, 2.6, 0.8]}>
          <sphereGeometry args={[0.12, 8, 8]} />
          <meshBasicMaterial ref={beacon} toneMapped={false} color={palette.signal} />
        </mesh>
      </group>
    </group>
  );
}
