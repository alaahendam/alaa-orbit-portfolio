"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Color, Matrix4, Object3D, TorusGeometry, type Group, type InstancedMesh } from "three";
import { WORLD } from "@/lib/world";
import { useGame } from "@/store/game";
import { useDispose } from "@/hooks/useDispose";
import { NavLights, type NavLight } from "@/components/game/objects/NavLights";

const RADIUS = WORLD.asset.size;
const MODULES = 24;
const STEP = (Math.PI * 2) / MODULES;
const ARC = STEP * 0.94;
const TUBE = 9;
/** Each module runs its own deploy cycle; most of the time it's docked. */
const CYCLE = 48;
const UNDOCKED = 0.38; // fraction of the cycle spent away from its berth

const dummy = new Object3D();
const base = new Matrix4();
const glowColor = new Color();

const hull = { color: "#868b94", metalness: 0.62, roughness: 0.42 } as const;

function moduleOffset(i: number, t: number): number {
  // 0 = docked … 1 = fully away. Out quickly, long cinematic approach back in.
  const local = ((t / CYCLE + i * 0.317) % 1 + 1) % 1;
  if (local > UNDOCKED) return 0;
  const k = local / UNDOCKED;
  if (k < 0.15) return k / 0.15;
  const back = (k - 0.15) / 0.85;
  return 1 - back * back * (3 - 2 * back);
}

/**
 * ASSET Ring — a massive modular orbital ring. Modules (micro-frontends)
 * independently undock and fly back into their berths, thrusters firing,
 * while the whole structure turns slowly. Everything is instanced.
 */
export function AssetRing() {
  const spin = useRef<Group>(null);
  const arcs = useRef<InstancedMesh>(null);
  const collars = useRef<InstancedMesh>(null);
  const fins = useRef<InstancedMesh>(null);
  const windows = useRef<InstancedMesh>(null);
  const thrusters = useRef<InstancedMesh>(null);
  const reduced = useGame((s) => s.reducedMotion);

  const arcGeo = useMemo(() => {
    const g = new TorusGeometry(RADIUS, TUBE, 6, 10, ARC);
    g.rotateZ(-ARC / 2); // centre the arc on +X so a module rotates about its middle
    return g;
  }, []);
  const windowGeo = useMemo(() => {
    const g = new TorusGeometry(RADIUS - TUBE * 0.92, 0.45, 3, 10, ARC * 0.9);
    g.rotateZ(-ARC * 0.45);
    return g;
  }, []);
  useDispose(arcGeo, windowGeo);

  const lights = useMemo<NavLight[]>(
    () =>
      Array.from({ length: MODULES }, (_, i) => {
        const a = i * STEP + STEP / 2;
        const r = RADIUS + TUBE + 0.6;
        return { position: [Math.cos(a) * r, Math.sin(a) * r, 0] as const, kind: i % 4 === 0 ? "white" : i % 2 ? "red" : "green", phase: i * 0.21 };
      }),
    [],
  );

  useFrame(({ clock }, dt) => {
    const t = reduced ? 0 : clock.elapsedTime;
    if (spin.current) spin.current.rotation.z += dt * 0.004;
    const A = arcs.current;
    const C = collars.current;
    const F = fins.current;
    const W = windows.current;
    const T = thrusters.current;
    if (!A || !C || !F || !W || !T) return;
    for (let i = 0; i < MODULES; i++) {
      const away = moduleOffset(i, t);
      const mid = i * STEP;
      // module pose: displaced outward + off-plane, slightly yawed while away
      dummy.position.set(Math.cos(mid) * away * 70, Math.sin(mid) * away * 70, away * 34);
      dummy.rotation.set(away * 0.12, away * 0.1, mid + away * 0.05);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      A.setMatrixAt(i, dummy.matrix);
      W.setMatrixAt(i, dummy.matrix);
      // collar + fins + thruster in module space (start of arc)
      base.copy(dummy.matrix);
      dummy.position.set(Math.cos(-ARC / 2) * RADIUS, Math.sin(-ARC / 2) * RADIUS, 0);
      dummy.rotation.set(0, 0, -ARC / 2);
      dummy.updateMatrix();
      C.setMatrixAt(i, dummy.matrix.premultiply(base));
      dummy.position.set(RADIUS + TUBE + 5, 0, 0);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      F.setMatrixAt(i, dummy.matrix.premultiply(base));
      // thruster glow while manoeuvring
      const firing = away > 0.02 && away < 0.98 ? 1 : 0;
      dummy.position.set(Math.cos(ARC / 2) * RADIUS, Math.sin(ARC / 2) * RADIUS, -TUBE);
      dummy.scale.setScalar(firing ? 1 + Math.sin(clock.elapsedTime * 30 + i) * 0.15 : 0.0001);
      dummy.updateMatrix();
      T.setMatrixAt(i, dummy.matrix.premultiply(base));
      W.setColorAt(i, glowColor.setRGB(1.1, 0.75, 0.4).multiplyScalar(away > 0.5 ? 0.3 : 1));
    }
    A.instanceMatrix.needsUpdate = true;
    C.instanceMatrix.needsUpdate = true;
    F.instanceMatrix.needsUpdate = true;
    W.instanceMatrix.needsUpdate = true;
    T.instanceMatrix.needsUpdate = true;
    if (W.instanceColor) W.instanceColor.needsUpdate = true;
  });

  return (
    <group position={WORLD.asset.position} rotation={[1.05, 0.35, 0]}>
      <group ref={spin}>
        <instancedMesh ref={arcs} args={[arcGeo, undefined, MODULES]} frustumCulled={false}>
          <meshStandardMaterial {...hull} flatShading />
        </instancedMesh>
        <instancedMesh ref={windows} args={[windowGeo, undefined, MODULES]} frustumCulled={false}>
          <meshBasicMaterial toneMapped={false} />
        </instancedMesh>
        <instancedMesh ref={collars} args={[undefined, undefined, MODULES]} frustumCulled={false}>
          <boxGeometry args={[TUBE * 2.6, 4, TUBE * 2.6]} />
          <meshStandardMaterial color="#4c5058" metalness={0.75} roughness={0.38} />
        </instancedMesh>
        <instancedMesh ref={fins} args={[undefined, undefined, MODULES]} frustumCulled={false}>
          <boxGeometry args={[10, 0.6, 26]} />
          <meshStandardMaterial color="#2a2e35" metalness={0.5} roughness={0.5} />
        </instancedMesh>
        <instancedMesh ref={thrusters} args={[undefined, undefined, MODULES]} frustumCulled={false}>
          <sphereGeometry args={[1.6, 8, 6]} />
          <meshBasicMaterial color={[1.8, 2.6, 4]} toneMapped={false} />
        </instancedMesh>
        <NavLights lights={lights} size={0.9} period={2.4} />
      </group>
    </group>
  );
}
