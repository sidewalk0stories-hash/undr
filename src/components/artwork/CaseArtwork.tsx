'use client';
import { Suspense, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Edges, useTexture } from '@react-three/drei';
import type { Group } from 'three';
import type { Slot } from '@/lib/layout';
import SafeBoundary from '@/components/museum/SafeBoundary';
import ArtworkModel from './ArtworkModel';
import { photoSize } from './useFit';
import Plaque from './Plaque';

function Stone() {
  return (
    <mesh position={[0, 0.3, 0]}>
      <icosahedronGeometry args={[0.3, 0]} />
      <meshStandardMaterial color="#8a8278" roughness={0.7} />
    </mesh>
  );
}

function PhotoCard({ url, boxed }: { url: string; boxed: boolean }) {
  const tex = useTexture(url);
  const [w, h] = photoSize(tex, boxed ? 0.95 : 1.1, boxed ? 0.95 : 1.2);
  return (
    <mesh position={[0, h / 2, 0]}>
      <planeGeometry args={[w, h]} />
      <meshBasicMaterial map={tex} transparent side={2} />
    </mesh>
  );
}

interface Props {
  slot: Slot;
  onSelect: (slot: Slot) => void;
}

/**
 * Teca di vetro (case), piedistallo aperto (pedestal) o oggetto a terra (floor).
 * Con un file 3D l'oggetto gira; con una foto si gira verso di te.
 */
export default function CaseArtwork({ slot, onSelect }: Props) {
  const { artwork } = slot;
  const boxed = artwork.display === 'case';
  const onFloor = artwork.display === 'floor';
  const baseHeight = boxed ? 1 : onFloor ? 0 : 0.9;
  const spin = useRef<Group>(null);
  const isModel = !!artwork.model;
  const isPhoto = !isModel && !!artwork.image;

  useFrame(({ camera }, delta) => {
    const g = spin.current;
    if (!g) return;
    if (isPhoto) g.rotation.y = Math.atan2(camera.position.x - slot.position[0], camera.position.z - slot.position[2]) - slot.rotationY;
    else g.rotation.y += Math.min(delta, 0.05) * 0.6;
  });

  return (
    <group
      position={slot.position}
      rotation={[0, slot.rotationY, 0]}
      onClick={(e) => {
        if (e.delta > 6) return;
        e.stopPropagation();
        onSelect(slot);
      }}
    >
      {!onFloor && (
        <mesh position={[0, baseHeight / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.2, baseHeight, 1.2]} />
          <meshStandardMaterial color="#e9e2d6" roughness={0.6} />
        </mesh>
      )}
      {boxed && (
        <mesh position={[0, 1.55, 0]}>
          <boxGeometry args={[1.1, 1.1, 1.1]} />
          <meshPhysicalMaterial color="#ffffff" transparent opacity={0.14} roughness={0.05} depthWrite={false} />
          <Edges color="#ffffff" />
        </mesh>
      )}
      {onFloor ? (
        // a terra: un piccolo leggio davanti all'opera
        <group position={[0.8, 0, 0.45]} rotation={[0, -0.5, 0]}>
          <mesh position={[0, 0.42, 0]}>
            <boxGeometry args={[0.04, 0.84, 0.04]} />
            <meshStandardMaterial color="#cfc6b8" roughness={0.6} />
          </mesh>
          <Plaque artwork={artwork} theme="dark" scale={1.4} position={[0, 0.9, 0]} rotation={[-Math.PI / 5, 0, 0]} />
        </group>
      ) : (
        // sul davanti del piedistallo
        <Plaque artwork={artwork} theme="dark" scale={1.5} position={[0, baseHeight - 0.22, 0.602]} />
      )}
      <group ref={spin} position={[0, onFloor ? 0 : baseHeight + 0.05, 0]}>
        <SafeBoundary fallback={<Stone />}>
          <Suspense fallback={<Stone />}>
            {isModel ? (
              <ArtworkModel url={artwork.model} size={boxed ? 0.9 : 1.1} />
            ) : isPhoto ? (
              <PhotoCard url={artwork.image} boxed={boxed} />
            ) : (
              <Stone />
            )}
          </Suspense>
        </SafeBoundary>
      </group>
    </group>
  );
}
