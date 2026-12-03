"use client";

import { SharedShaderMaterial } from "@/components/game/SharedShaderMaterial";
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  AdditiveBlending,
  Color,
  DoubleSide,
  LatheGeometry,
  Vector2,
  type Group,
  type Mesh,
  type MeshBasicMaterial,
} from "three";
import { runtime } from "@/lib/runtime";
import { useDispose } from "@/hooks/useDispose";
import { NavLights, type NavLight } from "@/components/game/objects/NavLights";

/** Soft engine plume: additive cone, hot core fading to transparent. */
const plumeVertex = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;
const plumeFragment = /* glsl */ `
uniform float uPower;
uniform float uTime;
uniform vec3 uColor;
varying vec2 vUv;
void main(){
  float along = 1.0 - vUv.y;                 // cone uv.y is 1 at the apex → 1 at nozzle, 0 at tip
  float core = pow(along, 2.2);
  float flicker = 0.9 + 0.1 * sin(uTime * 60.0 + along * 20.0);
  float edge = sin(vUv.x * 3.14159 * 2.0) * 0.08 + 0.92;
  float a = core * uPower * flicker * edge;
  gl_FragColor = vec4(uColor * a, a);
}
`;

const RCS_CLUSTERS: { pos: [number, number, number]; dir: [number, number, number]; yaw: number; pitch: number }[] = [
  // yaw: +1 fires on positive (left) yaw command; pitch: +1 on nose-up command
  { pos: [1.35, 0.1, -1.6], dir: [1, 0, 0], yaw: 1, pitch: 0 },
  { pos: [-1.35, 0.1, -1.6], dir: [-1, 0, 0], yaw: -1, pitch: 0 },
  { pos: [1.35, 0.1, 1.5], dir: [1, 0, 0], yaw: -1, pitch: 0 },
  { pos: [-1.35, 0.1, 1.5], dir: [-1, 0, 0], yaw: 1, pitch: 0 },
  { pos: [0, -0.55, -1.9], dir: [0, -1, 0], yaw: 0, pitch: 1 },
  { pos: [0, 0.75, -1.4], dir: [0, 1, 0], yaw: 0, pitch: -1 },
  { pos: [0, 0.75, 1.6], dir: [0, 1, 0], yaw: 0, pitch: 1 },
  { pos: [0, -0.55, 1.6], dir: [0, -1, 0], yaw: 0, pitch: -1 },
];

const hullLight = { color: "#a7acb3", metalness: 0.45, roughness: 0.5 } as const;
const hullMid = { color: "#7c8189", metalness: 0.55, roughness: 0.45 } as const;
const hullDark = { color: "#3d4148", metalness: 0.6, roughness: 0.5 } as const;

/**
 * Original scout craft (~5 m long, nose toward −Z): lathed fuselage with panel
 * banding, reflective canopy, twin engine nacelles with soft plumes, angled
 * radiators, a sensor mast, RCS quads that actually puff on rotation
 * commands, and aviation lights. Lit only by the star.
 */
export function ShipModel() {
  const plumes = useRef<(Group | null)[]>([]);
  const nozzles = useRef<(MeshBasicMaterial | null)[]>([]);
  const puffs = useRef<(Mesh | null)[]>([]);

  const fuselage = useMemo(() => {
    const pts = [
      [0.0, -2.9],
      [0.22, -2.7],
      [0.48, -2.2],
      [0.7, -1.4],
      [0.82, -0.4],
      [0.86, 0.8],
      [0.8, 1.7],
      [0.62, 2.2],
      [0.0, 2.25],
    ].map(([r, y]) => new Vector2(r, y));
    const g = new LatheGeometry(pts, 12);
    g.rotateX(Math.PI / 2); // lathe axis Y → ship axis Z (nose at −Z)
    g.scale(1, 0.78, 1); // slightly flattened section
    return g;
  }, []);
  useDispose(fuselage);

  const plumeUniforms = useMemo(
    () =>
      [0, 1].map(() => ({
        uPower: { value: 0 },
        uTime: { value: 0 },
        uColor: { value: new Color(0.7, 0.95, 2.0) },
      })),
    [],
  );

  const lights = useMemo<NavLight[]>(
    () => [
      { position: [-2.45, 0.02, 1.0], kind: "red" },
      { position: [2.45, 0.02, 1.0], kind: "green", phase: 0.05 },
      { position: [0, 0.98, 1.85], kind: "white", phase: 0.6 },
    ],
    [],
  );

  useFrame(({ clock }) => {
    const s = runtime.ship;
    const t = clock.elapsedTime;
    const power = Math.min(1, s.thrust * (s.boosting ? 1.35 : 0.8) + s.speed / 900);
    plumeUniforms.forEach((u) => {
      u.uPower.value += (power - u.uPower.value) * 0.15;
      u.uTime.value = t;
    });
    plumes.current.forEach((g, i) => {
      const pw = plumeUniforms[i].uPower.value;
      if (g) g.scale.set(1, 1, 0.4 + pw * 1.8);
      nozzles.current[i]?.color.setRGB(0.15 + pw * 0.35, 0.2 + pw * 0.45, 0.35 + pw * 0.75);
    });
    RCS_CLUSTERS.forEach((c, i) => {
      const p = puffs.current[i];
      if (!p) return;
      const cmd = c.yaw * s.rcsYaw + c.pitch * s.rcsPitch;
      const on = cmd > 0.15 ? Math.min(cmd, 1) * (0.75 + 0.25 * Math.sin(t * 50 + i * 2)) : 0;
      p.scale.setScalar(on > 0 ? 0.25 + on * 0.75 : 0.0001);
    });
  });

  return (
    <group>
      {/* fuselage + panel bands */}
      <mesh geometry={fuselage}>
        <meshStandardMaterial {...hullLight} />
      </mesh>
      {[-1.6, -0.3, 1.0].map((z) => (
        <mesh key={z} position={[0, 0, z]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.78]}>
          <cylinderGeometry args={[0.875, 0.875, 0.08, 12, 1, true]} />
          <meshStandardMaterial {...hullDark} side={DoubleSide} />
        </mesh>
      ))}
      {/* canopy */}
      <mesh position={[0, 0.42, -1.25]} scale={[0.46, 0.32, 0.95]}>
        <sphereGeometry args={[1, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#0c1218" metalness={0.95} roughness={0.06} envMapIntensity={1.6} />
      </mesh>
      {/* dorsal spine + sensor mast */}
      <mesh position={[0, 0.66, 0.6]}>
        <boxGeometry args={[0.32, 0.2, 2.2]} />
        <meshStandardMaterial {...hullMid} />
      </mesh>
      <mesh position={[0.2, 1.0, 1.2]} rotation={[0.3, 0, 0]}>
        <cylinderGeometry args={[0.025, 0.025, 0.8, 4]} />
        <meshStandardMaterial {...hullDark} />
      </mesh>
      {/* stub wings + nacelles */}
      {[-1, 1].map((side, i) => (
        <group key={side}>
          <mesh position={[side * 1.25, -0.08, 0.7]} rotation={[0, side * -0.12, side * -0.06]}>
            <boxGeometry args={[1.9, 0.12, 1.8]} />
            <meshStandardMaterial {...hullMid} />
          </mesh>
          <group position={[side * 1.75, -0.18, 0.9]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.34, 0.4, 2.4, 12]} />
              <meshStandardMaterial {...hullLight} />
            </mesh>
            <mesh position={[0, 0, 1.3]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.3, 0.38, 0.3, 12, 1, true]} />
              <meshStandardMaterial {...hullDark} side={DoubleSide} />
            </mesh>
            {/* nozzle glow disc */}
            <mesh position={[0, 0, 1.36]}>
              <circleGeometry args={[0.22, 16]} />
              <meshBasicMaterial ref={(el) => void (nozzles.current[i] = el)} color={[0.25, 0.35, 0.6]} toneMapped={false} />
            </mesh>
            {/* plume (cone points +Z, away from the nose) */}
            <group position={[0, 0, 1.4]} ref={(el) => void (plumes.current[i] = el)}>
              <mesh position={[0, 0, 1.1]} rotation={[Math.PI / 2, 0, 0]}>
                <coneGeometry args={[0.28, 2.2, 14, 1, true]} />
                <SharedShaderMaterial
                  vertexShader={plumeVertex}
                  fragmentShader={plumeFragment}
                  uniforms={plumeUniforms[i]}
                  transparent
                  depthWrite={false}
                  blending={AdditiveBlending}
                  side={DoubleSide}
                />
              </mesh>
            </group>
          </group>
          {/* angled radiator fin */}
          <mesh position={[side * 0.55, 0.62, 1.55]} rotation={[0.1, 0, side * 0.55]}>
            <boxGeometry args={[0.05, 0.9, 1.1]} />
            <meshStandardMaterial color="#c9ccd0" metalness={0.3} roughness={0.6} />
          </mesh>
        </group>
      ))}
      {/* RCS quads: tiny nozzles + puffs */}
      {RCS_CLUSTERS.map((c, i) => (
        <group key={i} position={c.pos}>
          <mesh>
            <boxGeometry args={[0.14, 0.14, 0.14]} />
            <meshStandardMaterial {...hullDark} />
          </mesh>
          <mesh ref={(el) => void (puffs.current[i] = el)} position={[c.dir[0] * 0.35, c.dir[1] * 0.35, c.dir[2] * 0.35]} scale={0.0001}>
            <sphereGeometry args={[0.28, 8, 6]} />
            <meshBasicMaterial color={[1.4, 1.5, 1.7]} toneMapped={false} transparent opacity={0.55} depthWrite={false} />
          </mesh>
        </group>
      ))}
      <NavLights lights={lights} size={0.06} period={1.5} />
      {/* cinematographer's fill: faint, cold, short range — reads the hull on
          the night side without touching any body's shading */}
      <pointLight position={[0, 4, 9]} color="#7f9cc8" intensity={28} distance={24} decay={2} />
    </group>
  );
}
