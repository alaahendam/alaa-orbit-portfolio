"use client";

import { useRef } from "react";
import { Vector3 } from "three";
import type { FragmentId } from "@/data/profile";
import { runtime } from "@/lib/runtime";
import { TARGET_IDS, WORLD, type TargetId } from "@/lib/world";
import { useRafLoop } from "@/hooks/useRafLoop";
import { isGateOpen, useGame } from "@/store/game";

const SIZE = 168;
const RANGE = 1600;
const rel = new Vector3();

/** Heading-up radar: blips for every object, sweep line, altitude ticks. */
export function Radar() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const blips = useRef(new Map<TargetId, [number, number]>());

  /** Click a blip to make it the autopilot destination. */
  const onPick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    let best: TargetId | null = null;
    let bestD = 14;
    blips.current.forEach(([bx, by], id) => {
      const d = Math.hypot(bx - x, by - y);
      if (d < bestD) {
        bestD = d;
        best = id;
      }
    });
    if (best) useGame.getState().setSelectedTarget(best);
  };

  useRafLoop((_, time) => {
    const c = canvas.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (c.width !== SIZE * dpr) {
      c.width = SIZE * dpr;
      c.height = SIZE * dpr;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, SIZE, SIZE);
    const r = SIZE / 2 - 6;
    const cx = SIZE / 2;
    const cy = SIZE / 2;
    const { decoded, discovered, reducedMotion } = useGame.getState();
    const gateOpen = isGateOpen(decoded.length);

    // rings + cross
    ctx.strokeStyle = "rgba(233,227,211,0.14)";
    ctx.lineWidth = 1;
    for (const k of [1, 0.66, 0.33]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r * k, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(cx - r, cy);
    ctx.lineTo(cx + r, cy);
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx, cy + r);
    ctx.stroke();

    // sweep
    if (!reducedMotion) {
      const a = (time * 1.4) % (Math.PI * 2);
      const grad = ctx.createConicGradient(a - Math.PI / 2, cx, cy);
      grad.addColorStop(0, "rgba(255,138,42,0.0)");
      grad.addColorStop(0.92, "rgba(255,138,42,0.0)");
      grad.addColorStop(1, "rgba(255,138,42,0.22)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // blips, rotated into the ship's frame (forward = up)
    const yaw = runtime.ship.yaw;
    const fx = -Math.sin(yaw);
    const fz = -Math.cos(yaw);
    const rx = Math.cos(yaw);
    const rz = -Math.sin(yaw);
    for (const id of TARGET_IDS) {
      if (id === "gate" && !gateOpen && !discovered.includes("gate")) continue;
      rel.set(...WORLD[id].position).sub(runtime.ship.position);
      let x = (rel.x * rx + rel.z * rz) / RANGE;
      let y = -(rel.x * fx + rel.z * fz) / RANGE;
      const len = Math.hypot(x, y);
      const clamped = len > 1;
      if (clamped) {
        x /= len;
        y /= len;
      }
      const px = cx + x * r;
      const py = cy + y * r;
      blips.current.set(id, [px, py]);
      if (id === useGame.getState().selectedTarget) {
        ctx.strokeStyle = "#e9e3d3";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(px, py, 7, 0, Math.PI * 2);
        ctx.stroke();
      }
      const isDecoded = id !== "gate" && decoded.includes(id as FragmentId);
      const known = discovered.includes(id);
      const color =
        id === "gate" ? (gateOpen ? "#e9e3d3" : "#d9481c") : isDecoded ? "#7cf4ff" : known ? "#ff8a2a" : "rgba(255,138,42,0.45)";
      ctx.fillStyle = color;
      ctx.strokeStyle = color;
      if (id === "gate") {
        ctx.beginPath();
        ctx.arc(px, py, 4, 0, Math.PI * 2);
        ctx.lineWidth = 1.5;
        ctx.stroke();
      } else {
        const pulse = known || reducedMotion ? 1 : 0.6 + 0.4 * Math.sin(time * 4);
        ctx.globalAlpha = clamped ? 0.55 : pulse;
        ctx.fillRect(px - 2.5, py - 2.5, 5, 5);
        ctx.globalAlpha = 1;
      }
      // altitude tick: above/below the ship
      if (!clamped && Math.abs(rel.y) > 6) {
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px, py + (rel.y > 0 ? -6 : 6));
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    // ship
    ctx.fillStyle = "#e9e3d3";
    ctx.beginPath();
    ctx.moveTo(cx, cy - 6);
    ctx.lineTo(cx + 4, cy + 4);
    ctx.lineTo(cx - 4, cy + 4);
    ctx.closePath();
    ctx.fill();
  });

  return (
    <div className="frame bg-ink/60 p-1.5 backdrop-blur-sm">
      <canvas
        ref={canvas}
        onClick={onPick}
        className="pointer-events-auto cursor-crosshair"
        style={{ width: SIZE, height: SIZE }}
        role="img"
        aria-label="Radar showing nearby objects. Click a blip to set it as the autopilot destination."
      />
      <p className="mt-1 flex justify-between font-mono text-[10px] uppercase tracking-[0.2em] text-dust">
        <span>Radar</span>
        <span>{RANGE} km</span>
      </p>
    </div>
  );
}
