'use client';
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type * as THREE from 'three';
import type { Slot } from '@/lib/layout';

/**
 * Solo nello Studio: una piccola punta dorata che ondeggia sopra l'opera scelta,
 * così si capisce subito quale stai modificando. I visitatori non la vedono mai.
 */
export default function SelectMarker({ slot }: { slot: Slot }) {
  const ref = useRef<THREE.Group>(null);
  const wall = slot.kind === 'wall';
  // sui quadri sta sopra la cornice, un po' staccata dal muro; sugli oggetti sopra la teca
  const base: [number, number, number] = wall
    ? [slot.position[0] + Math.sin(slot.rotationY) * 0.25, slot.position[1] + 1.05, slot.position[2] + Math.cos(slot.rotationY) * 0.25]
    : [slot.position[0], 2.25, slot.position[2]];
  useFrame(({ clock }) => {
    const g = ref.current;
    if (!g) return;
    g.position.y = base[1] + Math.sin(clock.elapsedTime * 2.4) * 0.05;
    g.rotation.y = clock.elapsedTime * 1.2;
  });
  return (
    <group ref={ref} position={base}>
      <mesh rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.09, 0.2, 4]} />
        <meshBasicMaterial color="#ffcf70" toneMapped={false} fog={false} />
      </mesh>
    </group>
  );
}
