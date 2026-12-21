'use client';
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { Slot } from '@/lib/layout';
import type { Mood } from '@/lib/types';

interface SpotProps {
  from: [number, number, number];
  to: [number, number, number];
  shadow: boolean;
  /** Fiamma: la luce tremola piano, ognuna con un ritmo suo. */
  flame: boolean;
  seed: number;
}

function Spot({ from, to, shadow, flame, seed }: SpotProps) {
  const ref = useRef<THREE.SpotLight>(null);
  const target = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(...to);
    return o;
  }, [to]);
  const base = flame ? 2.3 : 1.7;

  useFrame(({ clock }) => {
    if (!flame || !ref.current) return;
    const t = clock.elapsedTime + seed * 3.1;
    // somma di onde lente e veloci: sembra una fiamma, non un lampeggio
    const f = 0.86 + 0.07 * Math.sin(t * 6.3) + 0.05 * Math.sin(t * 13.7 + seed) + 0.03 * Math.sin(t * 23.1 + seed * 2);
    ref.current.intensity = base * f;
  });

  return (
    <>
      <primitive object={target} />
      <spotLight
        ref={ref}
        position={from}
        target={target}
        color={flame ? '#ffad5e' : '#ffe3bd'}
        intensity={base}
        distance={flame ? 7 : 9}
        angle={flame ? 0.6 : 0.5}
        penumbra={flame ? 0.8 : 0.5}
        decay={1}
        castShadow={shadow}
        shadow-mapSize={[512, 512]}
        shadow-bias={-0.0005}
      />
    </>
  );
}

export default function Lights({ slots, high, mood = 'chiara' }: { slots: Slot[]; high: boolean; mood?: Mood }) {
  const flame = mood === 'candela';
  return (
    <>
      {flame ? <hemisphereLight args={['#8a5a34', '#1c120b', 0.7]} /> : <hemisphereLight args={['#fff3e0', '#6b5a4a', 1.0]} />}
      {slots.map((s, i) => (
        <Spot key={s.artwork.id} from={s.light.from} to={s.light.to} shadow={high && s.kind === 'center'} flame={flame} seed={i} />
      ))}
    </>
  );
}
