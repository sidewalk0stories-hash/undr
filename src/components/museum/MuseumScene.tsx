'use client';
import { useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import { Bloom, EffectComposer, N8AO, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { isHighQuality } from '@/lib/quality';
import type { Artwork, Room as RoomData } from '@/lib/types';
import { computeLayout, type Slot } from '@/lib/layout';
import { walkTo } from '@/lib/input';
import WallArtwork from '@/components/artwork/WallArtwork';
import CaseArtwork from '@/components/artwork/CaseArtwork';
import Room from './Room';
import Lights from './Lights';
import SweepLight from './SweepLight';
import Player from './Player';

interface Props {
  room: RoomData;
  artworks: Artwork[];
  started: boolean;
  onNear: (index: number) => void;
}

export default function MuseumScene({ room, artworks, started, onNear }: Props) {
  const layout = useMemo(() => computeLayout(room, artworks), [room, artworks]);
  const high = useMemo(isHighQuality, []);

  const goTo = (slot: Slot) => walkTo(slot.standing[0], slot.standing[1], slot.lookYaw);

  return (
    <Canvas
      camera={{ fov: 70, near: 0.1, far: 60 }}
      dpr={[1, 2]}
      shadows={high}
      onCreated={({ gl }) => {
        // mantiene l'intensità delle luci "classica" (stesso aspetto della prima versione)
        (gl as unknown as { useLegacyLights: boolean }).useLegacyLights = true;
      }}
    >
      <color attach="background" args={['#7a6857']} />
      <fog attach="fog" args={['#7a6857', 10, 42]} />
      {/* luce ambiente morbida da pannelli invisibili: dà riflessi al vetro e al pavimento, senza scaricare file */}
      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={1.4} color="#fff0dc" position={[0, 3.8, 0]} rotation-x={Math.PI / 2} scale={[8, 14, 1]} />
        <Lightformer form="rect" intensity={0.8} color="#ffe2c0" position={[-6, 2, 0]} rotation-y={Math.PI / 2} scale={[14, 3, 1]} />
        <Lightformer form="rect" intensity={0.8} color="#ffe2c0" position={[6, 2, 0]} rotation-y={-Math.PI / 2} scale={[14, 3, 1]} />
      </Environment>
      <Room width={layout.width} length={layout.length} high={high} />
      <Lights slots={layout.slots} high={high} />
      <SweepLight slots={layout.slots} />
      {layout.slots.map((slot) =>
        slot.kind === 'wall' ? (
          <WallArtwork key={slot.artwork.id} slot={slot} onSelect={goTo} />
        ) : (
          <CaseArtwork key={slot.artwork.id} slot={slot} onSelect={goTo} />
        ),
      )}
      <Player width={layout.width} length={layout.length} slots={layout.slots} enabled={started} onNear={onNear} />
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
        <planeGeometry args={[layout.width, layout.length]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      {high && (
        <EffectComposer multisampling={0}>
          <N8AO aoRadius={1.1} intensity={2.4} distanceFalloff={1} />
          <Bloom mipmapBlur luminanceThreshold={0.95} intensity={0.35} />
          <Vignette offset={0.3} darkness={0.5} />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        </EffectComposer>
      )}
    </Canvas>
  );
}
