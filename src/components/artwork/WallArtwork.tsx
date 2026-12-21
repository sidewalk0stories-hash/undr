'use client';
import { Suspense, useMemo } from 'react';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { reliefMap } from '@/lib/relief';
import type { Slot } from '@/lib/layout';
import SafeBoundary from '@/components/museum/SafeBoundary';
import { photoSize } from './useFit';
import Plaque, { PLAQUE_H, PLAQUE_W } from './Plaque';
import type { Artwork } from '@/lib/types';

/** La targhetta sta a destra dell'opera, allineata al bordo in basso. */
function Label({ artwork, w, h }: { artwork: Artwork; w: number; h: number }) {
  const k = 1.3;
  return <Plaque artwork={artwork} scale={k} position={[w / 2 + 0.14 + (PLAQUE_W * k) / 2, -h / 2 + (PLAQUE_H * k) / 2, 0.02]} />;
}

function Placeholder({ artwork }: { artwork: Artwork }) {
  return (
    <>
      <mesh position={[0, 0, 0.05]}>
        <planeGeometry args={[1.2, 1.5]} />
        <meshStandardMaterial color="#cfc6b8" roughness={0.9} />
      </mesh>
      <Label artwork={artwork} w={1.2} h={1.5} />
    </>
  );
}

/** Il pezzo esattamente com'è nella foto, appoggiato al muro: nessuna cornice, solo una lieve ombra. */
function Photo({ artwork }: { artwork: Artwork }) {
  const tex = useTexture(artwork.image);
  const [w, h] = photoSize(tex, 1.5, 1.7, artwork.size.widthCm / 100);
  const relief = useMemo(() => reliefMap(tex), [tex]);
  const scale = useMemo(() => new THREE.Vector2(0.6, 0.6), []);
  return (
    <>
      <mesh position={[0.04, -0.04, 0.03]}>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial map={tex} color="#000000" transparent opacity={0.5} depthWrite={false} />
      </mesh>
      <mesh position={[0, 0, 0.05]}>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial map={tex} normalMap={relief ?? undefined} normalScale={scale} transparent roughness={0.85} />
      </mesh>
      <Label artwork={artwork} w={w} h={h} />
    </>
  );
}

interface Props {
  slot: Slot;
  onSelect: (slot: Slot) => void;
}

export default function WallArtwork({ slot, onSelect }: Props) {
  const { artwork } = slot;
  return (
    <group position={slot.position} rotation={[0, slot.rotationY, 0]}>
      <SafeBoundary fallback={<Placeholder artwork={artwork} />}>
        <Suspense fallback={<Placeholder artwork={artwork} />}>
          {artwork.image ? <Photo artwork={artwork} /> : <Placeholder artwork={artwork} />}
        </Suspense>
      </SafeBoundary>
      <mesh
        position={[0, 0, 0.15]}
        onClick={(e) => {
          if (e.delta > 6) return;
          e.stopPropagation();
          onSelect(slot);
        }}
      >
        <boxGeometry args={[1.8, 2, 0.3]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}
