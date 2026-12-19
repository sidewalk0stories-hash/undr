'use client';
import { Suspense } from 'react';
import { useTexture } from '@react-three/drei';
import type { Slot } from '@/lib/layout';
import SafeBoundary from '@/components/museum/SafeBoundary';
import { photoSize } from './useFit';

function Placeholder() {
  return (
    <mesh position={[0, 0, 0.05]}>
      <planeGeometry args={[1.2, 1.5]} />
      <meshStandardMaterial color="#cfc6b8" roughness={0.9} />
    </mesh>
  );
}

/** Il pezzo esattamente com'è nella foto, appoggiato al muro: nessuna cornice, solo una lieve ombra. */
function Photo({ url, widthCm }: { url: string; widthCm: number }) {
  const tex = useTexture(url);
  const [w, h] = photoSize(tex, 1.5, 1.7, widthCm / 100);
  return (
    <>
      <mesh position={[0.04, -0.04, 0.03]}>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial map={tex} color="#000000" transparent opacity={0.5} depthWrite={false} />
      </mesh>
      <mesh position={[0, 0, 0.05]}>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial map={tex} transparent roughness={0.9} />
      </mesh>
    </>
  );
}

interface Props {
  slot: Slot;
  onSelect: (slot: Slot) => void;
}

export default function WallArtwork({ slot, onSelect }: Props) {
  const { image, size } = slot.artwork;
  return (
    <group position={slot.position} rotation={[0, slot.rotationY, 0]}>
      <SafeBoundary fallback={<Placeholder />}>
        <Suspense fallback={<Placeholder />}>
          {image ? <Photo url={image} widthCm={size.widthCm} /> : <Placeholder />}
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
