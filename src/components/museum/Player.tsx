'use client';
import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import type { Slot } from '@/lib/layout';
import { input, resetInput } from '@/lib/input';

interface Props {
  width: number;
  length: number;
  slots: Slot[];
  enabled: boolean;
  onNear: (index: number) => void;
  spawn?: 'front' | 'back';
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Camera in prima persona: trascina per guardare, ▲▼ o WASD per muoverti, tocco per andare. */
export default function Player({ width, length, slots, enabled, onNear, spawn = 'front' }: Props) {
  const { camera, gl } = useThree();
  const enabledRef = useRef(enabled);
  const last = useRef(-2);
  const drag = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    enabledRef.current = enabled;
  }, [enabled]);

  useEffect(() => {
    resetInput();
    camera.rotation.order = 'YXZ';
    if (spawn === 'back') {
      // tornando dalla sala dopo: davanti alla porta di fondo, girati verso l'ingresso
      camera.position.set(0, 1.6, -length / 2 + 2.6);
      input.yaw = Math.PI;
    } else {
      camera.position.set(0, 1.6, length / 2 - 3);
    }
  }, [camera, length, spawn]);

  useEffect(() => {
    const el = gl.domElement;
    const down = (e: PointerEvent) => {
      if (!enabledRef.current) return;
      drag.current = { x: e.clientX, y: e.clientY };
      input.target = null;
    };
    const move = (e: PointerEvent) => {
      const d = drag.current;
      if (!d) return;
      input.yaw -= (e.clientX - d.x) * 0.006;
      input.pitch = clamp(input.pitch - (e.clientY - d.y) * 0.005, -1.1, 1.1);
      drag.current = { x: e.clientX, y: e.clientY };
    };
    const up = () => {
      drag.current = null;
    };
    const typing = (e: KeyboardEvent) =>
      e.target instanceof HTMLElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName);
    const kd = (e: KeyboardEvent) => {
      if (!typing(e)) input.keys.add(e.key.toLowerCase());
    };
    const ku = (e: KeyboardEvent) => input.keys.delete(e.key.toLowerCase());

    el.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('keydown', kd);
    window.addEventListener('keyup', ku);
    return () => {
      el.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('keydown', kd);
      window.removeEventListener('keyup', ku);
    };
  }, [gl]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const k = input.keys;
    let x = camera.position.x;
    let z = camera.position.z;

    if (enabledRef.current) {
      const f = (input.forward || k.has('w') || k.has('arrowup') ? 1 : 0) - (input.back || k.has('s') || k.has('arrowdown') ? 1 : 0);
      const s = (k.has('d') || k.has('arrowright') ? 1 : 0) - (k.has('a') || k.has('arrowleft') ? 1 : 0);
      if (input.turnLeft) input.yaw += dt * 1.4;
      if (input.turnRight) input.yaw -= dt * 1.4;
      if (k.has('q')) input.yaw += dt * 1.6;
      if (k.has('e')) input.yaw -= dt * 1.6;
      if (f || s) input.target = null;

      const t = input.target;
      if (t) {
        t.t += dt;
        const dx = t.x - x;
        const dz = t.z - z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.05) {
          const step = Math.min(dist, 4 * dt);
          x += (dx / dist) * step;
          z += (dz / dist) * step;
        }
        let turned = true;
        if (t.yaw !== null) {
          let dy = t.yaw - input.yaw;
          dy = Math.atan2(Math.sin(dy), Math.cos(dy));
          const a = Math.min(1, 6 * dt);
          input.yaw += dy * a;
          input.pitch += (0 - input.pitch) * a;
          turned = Math.abs(dy) < 0.03;
        }
        if ((dist <= 0.05 && turned) || t.t > 6) input.target = null;
      }

      const sp = 2.6 * dt;
      x += (-Math.sin(input.yaw) * f + Math.cos(input.yaw) * s) * sp;
      z += (-Math.cos(input.yaw) * f - Math.sin(input.yaw) * s) * sp;
    }

    const hw = width / 2;
    const hl = length / 2;
    x = clamp(x, -hw + 0.6, hw - 0.6);
    z = clamp(z, -hl + 0.8, hl - 0.6);

    // le vetrine e i piedistalli non si attraversano
    for (const s of slots) {
      if (s.kind !== 'center') continue;
      const dx = x - s.position[0];
      const dz = z - s.position[2];
      const d = Math.hypot(dx, dz);
      if (d < 1.15 && d > 0.0001) {
        x = s.position[0] + (dx / d) * 1.15;
        z = s.position[2] + (dz / d) * 1.15;
      }
    }

    camera.position.set(x, 1.6, z);
    camera.rotation.set(input.pitch, input.yaw, 0);

    let best = -1;
    let bestDist = 3.4;
    slots.forEach((s, i) => {
      const d = Math.hypot(x - s.near[0], z - s.near[1]);
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    });
    const idx = best >= 0 ? slots[best].index : -1;
    if (idx !== last.current) {
      last.current = idx;
      onNear(idx);
    }
  });

  return null;
}
