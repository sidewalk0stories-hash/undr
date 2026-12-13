'use client';
import { useMemo } from 'react';
import * as THREE from 'three';
import { HALL_WIDTH } from '@/lib/layout';

function checker(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = '#d9d0c1';
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#8f8576';
  g.fillRect(0, 0, 64, 64);
  g.fillRect(64, 64, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function titleTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 192;
  const g = c.getContext('2d')!;
  g.fillStyle = '#f1eadd';
  g.font = 'italic 600 110px Georgia, serif';
  g.textAlign = 'center';
  g.fillText('Museo undr', 384, 125);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export default function Room({ length }: { length: number }) {
  const hw = HALL_WIDTH / 2;
  const hl = length / 2;
  const floorTex = useMemo(() => {
    const t = checker();
    t.repeat.set(HALL_WIDTH / 2, length / 2);
    return t;
  }, [length]);
  const title = useMemo(titleTexture, []);

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[HALL_WIDTH, length]} />
        <meshStandardMaterial map={floorTex} roughness={0.35} />
      </mesh>
      <mesh position={[0, 4, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[HALL_WIDTH, length]} />
        <meshStandardMaterial color="#1c1815" roughness={0.8} />
      </mesh>
      {/* pareti */}
      <mesh position={[-hw, 2, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[length, 4]} />
        <meshStandardMaterial color="#3b342d" roughness={0.95} />
      </mesh>
      <mesh position={[hw, 2, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[length, 4]} />
        <meshStandardMaterial color="#3b342d" roughness={0.95} />
      </mesh>
      <mesh position={[0, 2, -hl]}>
        <planeGeometry args={[HALL_WIDTH, 4]} />
        <meshStandardMaterial color="#3b342d" roughness={0.95} />
      </mesh>
      <mesh position={[0, 2, hl]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[HALL_WIDTH, 4]} />
        <meshStandardMaterial color="#3b342d" roughness={0.95} />
      </mesh>
      <mesh position={[0, 2.6, -hl + 0.02]}>
        <planeGeometry args={[6, 1.5]} />
        <meshBasicMaterial map={title} transparent />
      </mesh>
    </group>
  );
}
