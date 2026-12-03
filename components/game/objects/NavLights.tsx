"use client";

import { useLayoutEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Color, Object3D, type InstancedMesh } from "three";

export interface NavLight {
  position: readonly [number, number, number];
  kind: "red" | "green" | "white";
  /** blink phase offset, seconds */
  phase?: number;
}

const BASE: Record<NavLight["kind"], Color> = {
  red: new Color(6, 0.4, 0.25),
  green: new Color(0.4, 5, 0.9),
  white: new Color(5, 5, 4.6),
};
const OFF = new Color(0.02, 0.02, 0.02);
const tmp = new Color();
const dummy = new Object3D();

/**
 * Small aviation-style strobes: one instanced draw for all lights on a
 * structure. Short bright flashes, mostly off — the way real ones read.
 */
export function NavLights({ lights, size = 0.35, period = 1.6 }: { lights: NavLight[]; size?: number; period?: number }) {
  const mesh = useRef<InstancedMesh>(null);

  useLayoutEffect(() => {
    const m = mesh.current;
    if (!m) return;
    lights.forEach((l, i) => {
      dummy.position.set(...l.position);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
      m.setColorAt(i, OFF);
    });
    m.instanceMatrix.needsUpdate = true;
  }, [lights]);

  useFrame(({ clock }) => {
    const m = mesh.current;
    if (!m) return;
    const t = clock.elapsedTime;
    lights.forEach((l, i) => {
      const local = ((t + (l.phase ?? 0)) % period) / period;
      const on = local < 0.08 || (l.kind === "white" && local > 0.16 && local < 0.22);
      m.setColorAt(i, on ? BASE[l.kind] : tmp.copy(BASE[l.kind]).multiplyScalar(0.03));
    });
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, lights.length]} frustumCulled={false}>
      <sphereGeometry args={[size, 8, 6]} />
      <meshBasicMaterial toneMapped={false} />
    </instancedMesh>
  );
}
