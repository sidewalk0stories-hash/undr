'use client';
import { useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import type { Artwork } from '@/lib/types';
import { computeLayout, type Slot } from '@/lib/layout';
import { walkTo } from '@/lib/input';
import WallArtwork from '@/components/artwork/WallArtwork';
import CaseArtwork from '@/components/artwork/CaseArtwork';
import Room from './Room';
import Lights from './Lights';
import Player from './Player';

interface Props {
  artworks: Artwork[];
  started: boolean;
  onNear: (index: number) => void;
}

export default function MuseumScene({ artworks, started, onNear }: Props) {
  const layout = useMemo(() => computeLayout(artworks), [artworks]);

  const goTo = (slot: Slot) => walkTo(slot.standing[0], slot.standing[1], slot.lookYaw);

  return (
    <Canvas
      camera={{ fov: 70, near: 0.1, far: 60 }}
      dpr={[1, 2]}
      onCreated={({ gl }) => {
        // mantiene l'intensità delle luci "classica" (stesso aspetto della prima versione)
        (gl as unknown as { useLegacyLights: boolean }).useLegacyLights = true;
      }}
    >
      <color attach="background" args={['#7a6857']} />
      <fog attach="fog" args={['#7a6857', 10, 42]} />
      <Room length={layout.length} />
      <Lights slots={layout.slots} />
      {layout.slots.map((slot) =>
        slot.kind === 'wall' ? (
          <WallArtwork key={slot.artwork.id} slot={slot} onSelect={goTo} />
        ) : (
          <CaseArtwork key={slot.artwork.id} slot={slot} onSelect={goTo} />
        ),
      )}
      <Player length={layout.length} slots={layout.slots} enabled={started} onNear={onNear} />
      {/* toccando il pavimento ci si cammina sopra */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.001, 0]}
        onClick={(e) => {
          if (e.delta > 6) return;
          e.stopPropagation();
          walkTo(e.point.x, e.point.z, null);
        }}
      >
        <planeGeometry args={[14, layout.length]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </Canvas>
  );
}
