"use client";

import { useFrame } from "@react-three/fiber";
import { Vector3 } from "three";
import { runtime } from "@/lib/runtime";
import { TARGET_IDS, WORLD } from "@/lib/world";

const v = new Vector3();
const positions = TARGET_IDS.map((id) => ({ id, pos: new Vector3(...WORLD[id].position) }));

/**
 * Projects every target into screen space once per frame and stores the
 * result in `runtime.markers`. The DOM HUD reads it in its own rAF loop.
 */
export function Projector() {
  useFrame(({ camera, size }) => {
    for (const { id, pos } of positions) {
      v.copy(pos).project(camera);
      const behind = v.z > 1;
      let x = (v.x * 0.5 + 0.5) * size.width;
      let y = (-v.y * 0.5 + 0.5) * size.height;
      if (behind) {
        // mirror so off-screen arrows still point the right way
        x = size.width - x;
        y = size.height - y;
      }
      const onScreen = !behind && x >= 0 && x <= size.width && y >= 0 && y <= size.height;
      const m = runtime.markers.get(id);
      const distance = runtime.ship.position.distanceTo(pos);
      if (m) {
        m.x = x;
        m.y = y;
        m.onScreen = onScreen;
        m.distance = distance;
      } else {
        runtime.markers.set(id, { x, y, onScreen, distance });
      }
    }
  });
  return null;
}
