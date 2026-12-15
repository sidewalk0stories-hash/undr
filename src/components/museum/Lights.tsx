'use client';
import { useMemo } from 'react';
import * as THREE from 'three';
import { HALL_WIDTH, type Slot } from '@/lib/layout';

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
  const hw = HALL_WIDTH / 2;
  return (
    <>
      <hemisphereLight args={['#fff3e0', '#6b5a4a', 1.0]} />
      {slots.map((s) => {
        const z = s.position[2];
        if (s.kind === 'center') {
          return <Spot key={s.artwork.id} from={[s.position[0], 3.9, z]} to={[s.position[0], 1.4, z]} shadow={high} />;
        }
        const side = s.position[0] < 0 ? -1 : 1;
        return <Spot key={s.artwork.id} from={[side * (hw - 2.2), 3.9, z]} to={[side * hw, 1.7, z]} shadow={false} />;
      })}
    </>
  );
}
