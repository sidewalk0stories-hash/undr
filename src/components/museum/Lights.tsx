'use client';
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { Slot } from '@/lib/layout';
import type { Mood } from '@/lib/types';
import { resolveLook, toneColor, type RoomLook } from '@/lib/look';

interface SpotProps {
  from: [number, number, number];
  to: [number, number, number];
  shadow: boolean;
  /** Fiamma: la luce tremola piano, ognuna con un ritmo suo. */
  flame: boolean;
  seed: number;
  color: string;
  power: number;
}

function Spot({ from, to, shadow, flame, seed, color, power }: SpotProps) {
  const ref = useRef<THREE.SpotLight>(null);
  const target = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(...to);
    return o;
  }, [to]);
  const base = (flame ? 2.3 : 1.7) * power;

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
        color={color}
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

interface Props {
  slots: Slot[];
  high: boolean;
  mood?: Mood;
  /** Tono, forza e tremolio scelti nello Studio; se manca, quelli dell'atmosfera. */
  look?: Partial<RoomLook>;
}

export default function Lights({ slots, high, mood = 'chiara', look }: Props) {
  const L = resolveLook(mood, look);
  const flame = L.flicker;
  const power = L.lightPower / 100;
  const color = toneColor(L.light, flame);
  return (
    <>
      {mood === 'candela' ? <hemisphereLight args={['#8a5a34', '#1c120b', 0.7 * power]} /> : <hemisphereLight args={['#fff3e0', '#6b5a4a', 1.0 * power]} />}
      {slots.map((s, i) => (
        <Spot key={s.artwork.id} from={s.light.from} to={s.light.to} shadow={high && s.kind === 'center'} flame={flame} seed={i} color={color} power={power} />
      ))}
    </>
  );
}
