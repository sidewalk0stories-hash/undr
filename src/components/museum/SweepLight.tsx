'use client';
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { Slot } from '@/lib/layout';

const NEAR = 3.4; // come la scheda: la luce parte quando sei davanti all'opera
const PERIOD = 16; // secondi per andare da un lato all'altro e tornare

/**
 * Una sola luce radente che scorre piano sull'opera appesa davanti a cui ti trovi,
 * per far vedere il rilievo della materia. Resta sempre accesa nella scena
 * (a intensità zero quando non serve) così il telefono non deve ricalcolare nulla.
 */
export default function SweepLight({ slots }: { slots: Slot[] }) {
  const light = useRef<THREE.SpotLight>(null);
  const target = useMemo(() => new THREE.Object3D(), []);
  const walls = useMemo(() => slots.filter((s) => s.kind === 'wall'), [slots]);
  const level = useRef(0);
  const current = useRef<Slot | null>(null);

  useFrame(({ camera, clock }, delta) => {
    const l = light.current;
    if (!l) return;
    let best: Slot | null = null;
    let bestDist = NEAR;
    for (const s of walls) {
      const d = Math.hypot(camera.position.x - s.near[0], camera.position.z - s.near[1]);
      if (d < bestDist) {
        bestDist = d;
        best = s;
      }
    }
    if (best) current.current = best;
    // si accende e si spegne piano
    level.current += ((best ? 1 : 0) - level.current) * Math.min(1, delta * 1.5);
    l.intensity = level.current * 2.2;
    const s = current.current;
    if (!s) return;
    const [cx, cy, cz] = s.position;
    const r = s.rotationY;
    const nx = Math.sin(r);
    const nz = Math.cos(r);
    const tx = Math.cos(r);
    const tz = -Math.sin(r);
    const sweep = Math.sin((clock.elapsedTime / PERIOD) * Math.PI * 2) * 1.1;
    // la luce sta vicina al muro e di lato: così sfiora la superficie
    l.position.set(cx + nx * 0.55 + tx * (sweep + 1.4), cy + 0.5, cz + nz * 0.55 + tz * (sweep + 1.4));
    target.position.set(cx + tx * sweep * 0.6, cy, cz + tz * sweep * 0.6);
    target.updateMatrixWorld();
  });

  return (
    <>
      <primitive object={target} />
      <spotLight ref={light} target={target} color="#ffe6c4" intensity={0} distance={5} angle={0.75} penumbra={0.9} decay={1} />
    </>
  );
}
