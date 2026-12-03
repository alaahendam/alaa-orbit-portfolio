"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Color, Object3D, type Group, type InstancedMesh } from "three";
import { WORLD } from "@/lib/world";
import { createRng } from "@/lib/rng";
import { palette } from "@/lib/palette";
import { useGame } from "@/store/game";

const N = 100;
const CYCLE = 5.5;
const MOVE = 1.4;

type Layout = { pos: Float32Array; occupied: Uint8Array };

function buildLayouts(): Layout[] {
  const rng = createRng(2023);
  const mk = (fill: (i: number, out: Float32Array) => void): Layout => {
    const pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) fill(i, pos);
    const occupied = new Uint8Array(N);
    for (let i = 0; i < N; i++) occupied[i] = rng() < 0.38 ? 1 : 0;
    return { pos, occupied };
  };
  const set = (out: Float32Array, i: number, x: number, y: number, z: number) => {
    out[i * 3] = x;
    out[i * 3 + 1] = y;
    out[i * 3 + 2] = z;
  };
  // 1. open floor
  const floor = mk((i, o) => set(o, i, ((i % 10) - 4.5) * 1.3, 0, (Math.floor(i / 10) - 4.5) * 1.3));
  // 2. banquet: 12 tables of 4 + a stepped stage
  const tables = mk((i, o) => {
    if (i < 48) {
      const t = Math.floor(i / 4);
      const k = i % 4;
      const tx = ((t % 4) - 1.5) * 3.4;
      const tz = (Math.floor(t / 4) - 1) * 3.4 + 1.5;
      set(o, i, tx + ((k % 2) - 0.5) * 1.0, 0, tz + (Math.floor(k / 2) - 0.5) * 1.0);
    } else {
      const j = i - 48;
      set(o, i, ((j % 13) - 6) * 1.0, Math.floor(j / 13) * 0.45, -6 - Math.floor(j / 13) * 1.0);
    }
  });
  // 3. theatre arcs
  const theatre = mk((i, o) => {
    const row = Math.floor(i / 17);
    const k = i % 17;
    const r = 3.2 + row * 1.25;
    const a = (k / 16 - 0.5) * 2.1;
    set(o, i, Math.sin(a) * r, row * 0.4, Math.cos(a) * r - 4);
  });
  // 4. stacked lattice block
  const block = mk((i, o) => set(o, i, ((i % 5) - 2) * 1.5, (Math.floor(i / 25) - 1.5) * 1.5, ((Math.floor(i / 5) % 5) - 2) * 1.5));
  return [floor, tables, theatre, block];
}

const dummy = new Object3D();
const AMBER = new Color(2.4, 0.95, 0.28);
const FREE = new Color(palette.holo).multiplyScalar(0.32);
const tmpColor = new Color();

/** GoPlace Station — glowing tiles that keep rearranging like a live seating plan. */
export function GoPlaceLattice() {
  const mesh = useRef<InstancedMesh>(null);
  const group = useRef<Group>(null);
  const layouts = useMemo(() => buildLayouts(), []);
  const delays = useMemo(() => {
    const rng = createRng(7);
    return Float32Array.from({ length: N }, () => rng() * 0.9);
  }, []);
  const state = useRef({ index: 0, since: 0 });

  useLayoutEffect(() => {
    if (!mesh.current) return;
    const l = layouts[0];
    for (let i = 0; i < N; i++) {
      dummy.position.set(l.pos[i * 3], l.pos[i * 3 + 1], l.pos[i * 3 + 2]);
      dummy.updateMatrix();
      mesh.current.setMatrixAt(i, dummy.matrix);
      mesh.current.setColorAt(i, l.occupied[i] ? AMBER : FREE);
    }
    mesh.current.instanceMatrix.needsUpdate = true;
    if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true;
  }, [layouts]);

  useFrame((_, dt) => {
    const m = mesh.current;
    if (!m) return;
    if (group.current) group.current.rotation.y += dt * 0.06;
    const st = state.current;
    st.since += dt * (useGame.getState().reducedMotion ? 0.5 : 1);
    if (st.since > CYCLE) {
      st.since = 0;
      st.index = (st.index + 1) % layouts.length;
    }
    const from = layouts[(st.index + layouts.length - 1) % layouts.length];
    const to = layouts[st.index];
    const moving = st.since < MOVE + 1;
    if (!moving) return;
    for (let i = 0; i < N; i++) {
      const raw = Math.min(Math.max((st.since - delays[i]) / MOVE, 0), 1);
      const t = raw * raw * (3 - 2 * raw);
      const a = i * 3;
      dummy.position.set(
        from.pos[a] + (to.pos[a] - from.pos[a]) * t,
        from.pos[a + 1] + (to.pos[a + 1] - from.pos[a + 1]) * t + Math.sin(t * Math.PI) * 1.6,
        from.pos[a + 2] + (to.pos[a + 2] - from.pos[a + 2]) * t,
      );
      dummy.rotation.set(0, Math.sin(t * Math.PI) * 1.2, 0);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
      tmpColor.copy(from.occupied[i] ? AMBER : FREE).lerp(to.occupied[i] ? AMBER : FREE, t);
      m.setColorAt(i, tmpColor);
    }
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  });

  return (
    <group position={WORLD.goplace.position} rotation={[0.35, 0, -0.15]} scale={WORLD.goplace.size / 8}>
      <group ref={group}>
        <instancedMesh ref={mesh} args={[undefined, undefined, N]} frustumCulled={false}>
          <boxGeometry args={[0.92, 0.14, 0.92]} />
          <meshBasicMaterial toneMapped={false} />
        </instancedMesh>
        <gridHelper args={[16, 16, palette.holo, palette.holoDeep]} position={[0, -1.2, 0]} />
        <mesh position={[0, -1.25, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[16, 16]} />
          <meshBasicMaterial color={palette.ink2} transparent opacity={0.6} depthWrite={false} />
        </mesh>
      </group>
    </group>
  );
}
