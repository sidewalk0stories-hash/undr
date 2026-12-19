'use client';
import { useMemo } from 'react';
import * as THREE from 'three';
import type { Slot } from '@/lib/layout';

function Spot({ from, to, shadow }: { from: [number, number, number]; to: [number, number, number]; shadow: boolean }) {
  const target = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(...to);
    return o;
  }, [to]);
  return (
    <>
      <primitive object={target} />
      <spotLight position={from} target={target} color="#ffe3bd" intensity={1.7} distance={9} angle={0.5} penumbra={0.5} decay={1} castShadow={shadow} shadow-mapSize={[512, 512]} shadow-bias={-0.0005} />
    </>
  );
}

export default function Lights({ slots, high }: { slots: Slot[]; high: boolean }) {
  return (
    <>
      <hemisphereLight args={['#fff3e0', '#6b5a4a', 1.0]} />
      {slots.map((s) => (
        <Spot key={s.artwork.id} from={s.light.from} to={s.light.to} shadow={high && s.kind === 'center'} />
      ))}
    </>
  );
}
