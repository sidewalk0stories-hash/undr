'use client';
import { resolveLook } from '@/lib/look';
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
import Door from './Door';
import SweepLight from './SweepLight';
import Player from './Player';
import SelectMarker from './SelectMarker';

interface Props {
  room: RoomData;
  artworks: Artwork[];
  started: boolean;
  onNear: (index: number) => void;
  /** Atmosfera della sala dopo e di quella prima, se esistono: decidono le porte. */
  next?: RoomData['mood'];
  prev?: RoomData['mood'];
  onDoor?: (dir: 1 | -1) => void;
  /** Da dove si entra: dall'ingresso (di solito) o dal fondo (tornando indietro). */
  spawn?: 'front' | 'back';
  /** Solo nello Studio: tocchi un'opera per sceglierla, e quella scelta ha un segno sopra. */
  onPick?: (id: string) => void;
  selectedId?: string | null;
}

/** Il colore che si intravede oltre la porta, in base all'atmosfera dell'altra sala. */
const GLOW = { chiara: '#e9d2b0', candela: '#5a3016' } as const;

export default function MuseumScene({ room, artworks, started, onNear, next, prev, onDoor, spawn = 'front', onPick, selectedId }: Props) {
  const dark = room.mood === 'candela';
  const gallery = resolveLook(room.mood, room.look).style === 'galleria' && !dark;
  // lo sfondo e la nebbia lontana seguono la sala
  const sky = dark ? '#1c130d' : gallery ? '#5a544c' : '#7a6857';
  // in galleria la luce diffusa è poca: parlano i faretti
  const env = dark ? 0.4 : gallery ? 0.35 : 1;
  const layout = useMemo(() => computeLayout(room, artworks), [room, artworks]);
  const high = useMemo(isHighQuality, []);

  const goTo = (slot: Slot) => {
    walkTo(slot.standing[0], slot.standing[1], slot.lookYaw);
    onPick?.(slot.artwork.id);
  };
  const picked = selectedId ? layout.slots.find((s) => s.artwork.id === selectedId) : undefined;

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
      <color attach="background" args={[sky]} />
      <fog attach="fog" args={[sky, dark ? 6 : 10, dark ? 30 : 42]} />
      {/* luce ambiente morbida da pannelli invisibili: dà riflessi al vetro e al pavimento, senza scaricare file */}
      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={1.4 * env} color="#fff0dc" position={[0, 3.8, 0]} rotation-x={Math.PI / 2} scale={[8, 14, 1]} />
        <Lightformer form="rect" intensity={0.8 * env} color="#ffe2c0" position={[-6, 2, 0]} rotation-y={Math.PI / 2} scale={[14, 3, 1]} />
        <Lightformer form="rect" intensity={0.8 * env} color="#ffe2c0" position={[6, 2, 0]} rotation-y={-Math.PI / 2} scale={[14, 3, 1]} />
      </Environment>
      <Room width={layout.width} length={layout.length} high={high} mood={room.mood} look={room.look} doorBack={!!next} />
      <Lights slots={layout.slots} high={high} mood={room.mood} look={room.look} />
      {next && onDoor && <Door side="back" length={layout.length} glow={GLOW[next]} onEnter={() => onDoor(1)} />}
      {prev && onDoor && <Door side="front" length={layout.length} glow={GLOW[prev]} onEnter={() => onDoor(-1)} />}
      <SweepLight slots={layout.slots} />
      {layout.slots.map((slot) =>
        slot.kind === 'wall' ? (
          <WallArtwork key={slot.artwork.id} slot={slot} onSelect={goTo} />
        ) : (
          <CaseArtwork key={slot.artwork.id} slot={slot} onSelect={goTo} />
        ),
      )}
      {picked && <SelectMarker slot={picked} />}
      <Player width={layout.width} length={layout.length} slots={layout.slots} enabled={started} onNear={onNear} spawn={spawn} />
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
