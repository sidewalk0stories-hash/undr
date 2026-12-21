'use client';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { Layout, Slot } from '@/lib/layout';
import WallArtwork from '@/components/artwork/WallArtwork';
import CaseArtwork from '@/components/artwork/CaseArtwork';
import Room from '@/components/museum/Room';
import Lights from '@/components/museum/Lights';

interface Props {
  layout: Layout;
  onSelect: (id: string) => void;
}

/**
 * Anteprima 3D della sala vista dall'alto, come una casa delle bambole:
 * trascina per girare, pizzica o usa la rotella per avvicinarti. Qualità leggera, come sul telefono.
 */
export default function Preview3D({ layout, onSelect }: Props) {
  const pick = (slot: Slot) => onSelect(slot.artwork.id);
  return (
    <Canvas
      className="preview3d"
      camera={{ fov: 50, near: 0.1, far: 200, position: [0, Math.max(layout.length, layout.width) * 0.8, layout.length * 0.55] }}
      dpr={[1, 1.5]}
      onCreated={({ gl }) => {
        (gl as unknown as { useLegacyLights: boolean }).useLegacyLights = true;
      }}
    >
      <color attach="background" args={['#2a221c']} />
      <Room width={layout.width} length={layout.length} high={false} open />
      <Lights slots={layout.slots} high={false} />
      {layout.slots.map((slot) =>
        slot.kind === 'wall' ? (
          <WallArtwork key={slot.artwork.id} slot={slot} onSelect={pick} />
        ) : (
          <CaseArtwork key={slot.artwork.id} slot={slot} onSelect={pick} />
        ),
      )}
      <OrbitControls target={[0, 0.8, 0]} maxPolarAngle={Math.PI / 2.1} minDistance={2} maxDistance={60} />
    </Canvas>
  );
}
