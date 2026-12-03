"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Color, Object3D, Vector3, type Group, type InstancedMesh } from "three";
import { WORLD } from "@/lib/world";
import { createRng } from "@/lib/rng";
import { useGame } from "@/store/game";
import { NavLights, type NavLight } from "@/components/game/objects/NavLights";

const N = 36; // deck modules
const CYCLE = 14; // seconds per floor plan
const MOVE = 5; // seconds a re-plan takes
const DECK_Y = -7;
const SPINE = 74;

type Layout = { pos: Float32Array; occupied: Uint8Array };

/** Four deck "floor plans" the modules slide between (the GoPlace metaphor). */
function buildLayouts(): Layout[] {
  const rng = createRng(2023);
  const make = (fill: (i: number) => [number, number]): Layout => {
    const pos = new Float32Array(N * 2);
    const occupied = new Uint8Array(N);
    for (let i = 0; i < N; i++) {
      const [x, z] = fill(i);
      pos[i * 2] = x;
      pos[i * 2 + 1] = z;
      occupied[i] = rng() < 0.45 ? 1 : 0;
    }
    return { pos, occupied };
  };
  const S = 6.4;
  return [
    make((i) => [((i % 6) - 2.5) * S, (Math.floor(i / 6) - 2.5) * S]), // open grid
    make((i) => {
      // two long wings
      const side = i < 18 ? -1 : 1;
      const k = i % 18;
      return [((k % 9) - 4) * S, side * (S * 1.2 + Math.floor(k / 9) * S)];
    }),
    make((i) => {
      // ring of tables
      const a = (i / N) * Math.PI * 2;
      const r = i % 2 ? S * 3.2 : S * 2.1;
      return [Math.cos(a) * r, Math.sin(a) * r];
    }),
    make((i) => {
      // cross / aisles
      const arm = i % 4;
      const k = Math.floor(i / 4) + 1;
      const d = k * S * 0.95;
      return arm === 0 ? [d, 0] : arm === 1 ? [-d, 0] : arm === 2 ? [0, d] : [0, -d];
    }),
  ];
}

const dummy = new Object3D();
const WINDOW_ON = new Color(1.5, 0.95, 0.5);
const WINDOW_OFF = new Color(0.02, 0.02, 0.025);
const tmpColor = new Color();
const toSun = new Vector3();

const white = { color: "#c9ccd1", metalness: 0.35, roughness: 0.55 } as const;
const truss = { color: "#6f737a", metalness: 0.8, roughness: 0.4 } as const;

/**
 * GoPlace Station — a working orbital station: truss spine, pressurised
 * habitat cylinders, sun-tracking solar wings, and a deck of modules that
 * slowly re-plan themselves like a live seating floor plan.
 */
export function GoPlaceLattice() {
  const root = useRef<Group>(null);
  const modules = useRef<InstancedMesh>(null);
  const windows = useRef<InstancedMesh>(null);
  const wings = useRef<(Group | null)[]>([]);
  const layouts = useMemo(() => buildLayouts(), []);
  const delays = useMemo(() => {
    const rng = createRng(7);
    return Float32Array.from({ length: N }, () => rng() * 1.5);
  }, []);
  const state = useRef({ index: 0, since: MOVE + 2 });

  const lights = useMemo<NavLight[]>(
    () => [
      { position: [SPINE / 2 + 1, 0, 0], kind: "white" },
      { position: [-SPINE / 2 - 1, 0, 0], kind: "white", phase: 0.4 },
      { position: [0, 4.2, 9], kind: "red", phase: 0.2 },
      { position: [0, 4.2, -9], kind: "green", phase: 0.7 },
    ],
    [],
  );

  const place = (layoutFrom: Layout, layoutTo: Layout, t: (i: number) => number) => {
    const m = modules.current;
    const w = windows.current;
    if (!m || !w) return;
    for (let i = 0; i < N; i++) {
      const k = t(i);
      const x = layoutFrom.pos[i * 2] + (layoutTo.pos[i * 2] - layoutFrom.pos[i * 2]) * k;
      const z = layoutFrom.pos[i * 2 + 1] + (layoutTo.pos[i * 2 + 1] - layoutFrom.pos[i * 2 + 1]) * k;
      dummy.position.set(x, DECK_Y, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
      dummy.position.y = DECK_Y + 0.75;
      dummy.updateMatrix();
      w.setMatrixAt(i, dummy.matrix);
      const on = k < 0.5 ? layoutFrom.occupied[i] : layoutTo.occupied[i];
      w.setColorAt(i, on ? tmpColor.copy(WINDOW_ON) : WINDOW_OFF);
    }
    m.instanceMatrix.needsUpdate = true;
    w.instanceMatrix.needsUpdate = true;
    if (w.instanceColor) w.instanceColor.needsUpdate = true;
  };

  useLayoutEffect(() => {
    place(layouts[0], layouts[0], () => 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one-time initial placement
  }, [layouts]);

  useFrame((_, dt) => {
    if (root.current) root.current.rotation.y += dt * 0.008;
    // solar wings track the star (around the spine axis)
    for (const wing of wings.current) {
      if (!wing) continue;
      // star (world origin) expressed in the wing mount's local frame
      toSun.set(0, 0, 0);
      wing.parent?.worldToLocal(toSun);
      toSun.sub(wing.position);
      // panel normal is +Y; rotating about the spine (X) turns it to (0, cos, sin)
      wing.rotation.x = Math.atan2(toSun.z, toSun.y);
    }
    const st = state.current;
    st.since += dt * (useGame.getState().reducedMotion ? 0.4 : 1);
    if (st.since > CYCLE) {
      st.since = 0;
      st.index = (st.index + 1) % layouts.length;
    }
    if (st.since > MOVE + 1.6) return;
    const from = layouts[(st.index + layouts.length - 1) % layouts.length];
    const to = layouts[st.index];
    place(from, to, (i) => {
      const raw = Math.min(Math.max((st.since - delays[i]) / MOVE, 0), 1);
      return raw * raw * (3 - 2 * raw);
    });
  });

  return (
    <group position={WORLD.goplace.position} rotation={[0.18, 0.6, -0.08]}>
      <group ref={root}>
        {/* truss spine */}
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[1.1, 1.1, SPINE, 12]} />
          <meshStandardMaterial {...truss} />
        </mesh>
        {Array.from({ length: 12 }, (_, i) => (
          <mesh key={i} position={[(i / 11 - 0.5) * SPINE, 0, 0]}>
            <boxGeometry args={[0.5, 3.4, 3.4]} />
            <meshStandardMaterial {...truss} />
          </mesh>
        ))}
        {/* habitat cylinders */}
        {[-16, -4, 8, 20].map((x, i) => (
          <group key={x} position={[x, 3.8, i % 2 ? 4 : -4]} rotation={[0, 0, Math.PI / 2]}>
            <mesh>
              <cylinderGeometry args={[2.8, 2.8, 11, 20]} />
              <meshStandardMaterial {...white} />
            </mesh>
            <mesh>
              <cylinderGeometry args={[2.85, 2.85, 0.5, 20]} />
              <meshStandardMaterial {...truss} />
            </mesh>
          </group>
        ))}
        {/* deck pylons */}
        {[-12, 12].map((x) => (
          <mesh key={x} position={[x, DECK_Y / 2, 0]}>
            <boxGeometry args={[1, -DECK_Y, 1]} />
            <meshStandardMaterial {...truss} />
          </mesh>
        ))}
        {/* deck modules (floor-plan metaphor) */}
        <instancedMesh ref={modules} args={[undefined, undefined, N]} frustumCulled={false}>
          <boxGeometry args={[5.6, 1.4, 5.6]} />
          <meshStandardMaterial {...white} />
        </instancedMesh>
        <instancedMesh ref={windows} args={[undefined, undefined, N]} frustumCulled={false}>
          <boxGeometry args={[4.4, 0.08, 0.22]} />
          <meshBasicMaterial toneMapped={false} />
        </instancedMesh>
        {/* sun-tracking solar wings at both ends of the spine */}
        {[-1, 1].map((side, wi) => (
          <group key={side} position={[side * (SPINE / 2 - 6), 0, 0]}>
            <group ref={(el) => void (wings.current[wi] = el)}>
              {[-1, 1].map((s) => (
                <group key={s} position={[0, 0, s * 15]}>
                  <mesh>
                    <boxGeometry args={[9, 0.12, 22]} />
                    <meshStandardMaterial color="#0d1b30" metalness={0.65} roughness={0.22} />
                  </mesh>
                  <mesh position={[0, 0.07, 0]}>
                    <boxGeometry args={[9.2, 0.05, 0.25]} />
                    <meshStandardMaterial {...truss} />
                  </mesh>
                </group>
              ))}
            </group>
          </group>
        ))}
        <NavLights lights={lights} size={0.35} period={1.8} />
      </group>
    </group>
  );
}
